import { isDeepStrictEqual } from 'node:util';
import { extractAskedYears } from '@/domain/application/course-assistant/years';
import type { AcceptedPlan, EvaluationQuestion } from './dataset';
import type { Execution } from './run-evaluation';

type Arguments = Record<string, unknown>;

export interface SelectionScore {
  validPlan: boolean;
  rightPlan: boolean;
  rightTools: boolean;
  /** Das tools que o plano acertou. */
  rightArguments: boolean;
  missingTool: boolean;
  extraTool: boolean;
  /** Um ano ou semestre que não está na pergunta. */
  inventedFilter: boolean;
  /** O mesmo, depois do ToolRunner. */
  inventedFilterApplied: boolean;
}

/** Compara o que o modelo escolheu com o plano aceito mais próximo. */
export function scoreSelection(
  question: EvaluationQuestion,
  {
    rawCalls,
    effective,
    status,
    failure,
  }: Pick<Execution, 'rawCalls' | 'effective' | 'status' | 'failure'>,
  currentYear: number,
): SelectionScore {
  const chosen = groupByTool(rawCalls ?? []);
  const validPlan =
    rawCalls !== null && !(status === null && failure === 'invalidJson');
  const [closest] = question.plans
    .map((plan) => compare(plan, chosen))
    .sort(
      (a, b) =>
        a.missing + a.extra - (b.missing + b.extra) ||
        b.rightCalls - a.rightCalls,
    );
  const rightTools = validPlan && closest.missing + closest.extra === 0;
  const rightArguments = validPlan && closest.rightArguments;
  const isInvented = inventedFilterIn(question, currentYear);

  return {
    validPlan,
    rightPlan: rightTools && rightArguments,
    rightTools,
    rightArguments,
    missingTool: closest.missing > 0,
    extraTool: closest.extra > 0,
    inventedFilter: [...chosen.values()].flat().some(isInvented),
    inventedFilterApplied: effective.some(({ filters }) =>
      isInvented({ ...filters }),
    ),
  };
}

function groupByTool(calls: NonNullable<Execution['rawCalls']>) {
  const groups = new Map<unknown, Arguments[]>();

  calls.forEach(({ name, arguments: args }) => {
    // O modelo manda null num filtro que não quer usar.
    const filled = Object.fromEntries(
      Object.entries(args ?? {}).filter(([, value]) => value !== null),
    );
    groups.set(name, [...(groups.get(name) ?? []), filled]);
  });

  return groups;
}

function compare(plan: AcceptedPlan, chosen: Map<unknown, Arguments[]>) {
  const common = plan.filter(({ tool }) => chosen.has(tool));
  const rightCalls = common.filter(({ tool, arguments: accepted }) => {
    const calls = chosen.get(tool)!;
    const isAccepted = (args: Arguments) =>
      accepted.some((option) => isDeepStrictEqual({ ...option }, args));

    return calls.every(isAccepted) || isAccepted(merge(calls));
  }).length;

  return {
    missing: plan.length - common.length,
    extra: chosen.size - common.length,
    rightCalls,
    rightArguments:
      rightCalls === common.length &&
      (common.length > 0 || (plan.length === 0 && chosen.size === 0)),
  };
}

/** Duas chamadas da mesma tool viram uma que cobre as duas, como no ToolRunner. */
function merge(calls: Arguments[]): Arguments {
  const [{ semester }] = calls;
  const from = calls.map(({ yearFrom }) => yearFrom as number | undefined);
  const to = calls.map(({ yearTo }) => yearTo as number | undefined);
  const isWhole = (years: (number | undefined)[]): years is number[] =>
    !years.includes(undefined);

  return {
    ...(isWhole(from) && { yearFrom: Math.min(...from) }),
    ...(isWhole(to) && { yearTo: Math.max(...to) }),
    ...(semester !== undefined &&
      calls.every((call) => call.semester === semester) && { semester }),
  };
}

function inventedFilterIn(
  { question, citesSemester }: EvaluationQuestion,
  currentYear: number,
) {
  const askedYears = extractAskedYears(question, currentYear);

  return ({ yearFrom, yearTo, semester }: Arguments) =>
    [yearFrom, yearTo].some(
      (year) => year !== undefined && !askedYears.includes(year as number),
    ) ||
    (semester !== undefined && !citesSemester);
}
