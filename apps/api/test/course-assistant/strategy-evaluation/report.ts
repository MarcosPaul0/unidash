import {
  TOOL_SELECTIONS,
  type ToolSelection,
} from '@/domain/application/assistant-tools/tool-planner';
import type { EvaluationQuestion } from './dataset';
import type { Judgment, JudgingKey, SampleAnswer } from './judging';
import { type Execution, executionKey } from './run-evaluation';
import { scoreSelection, type SelectionScore } from './score-selection';
import { scoreText, type TextJudgment } from './score-text';

const WEIGHTS = {
  rightPlan: 20,
  factual: 25,
  numeric: 10,
  complete: 5,
  latency: 15,
  tokens: 10,
  noFailure: 15,
};
const SAMPLE_SIZE = 20;
const MIN_AGREEMENT = 18;
const MAX_P_VALUE = 0.05;

export interface ReportInput {
  executions: Execution[];
  questions: EvaluationQuestion[];
  judgments: Judgment[];
  key: JudgingKey;
  /** null só num ensaio. */
  sample: SampleAnswer[] | null;
  rounds: number;
  currentYear: number;
  isRehearsal: boolean;
}

interface Scored {
  execution: Execution;
  selection: SelectionScore;
  judgment: TextJudgment;
  numeric: boolean | null;
  /** Certa para o juiz, e o código não discorda. */
  isCorrect: boolean;
  tokens: number;
}

interface Summary {
  correctQuestions: number;
  severeQuestions: number;
  rates: Record<keyof SelectionScore, number> & {
    correct: number;
    factual: number;
    /** null quando nenhuma pergunta do grupo pede número. */
    numeric: number | null;
    complete: number;
    clear: number;
    noFailure: number;
  };
  latencyP50Ms: number;
  latencyP95Ms: number;
  tokens: number;
  modelCalls: number;
  timeouts: number;
  failures: number;
  /** Só das perguntas que as duas acertaram. */
  efficiency: { latencyMs: number; tokens: number } | null;
  index: number | null;
}

type Comparison = Record<ToolSelection, Summary> & {
  name: string;
  questions: number;
  sharedQuestions: number;
};

export type Report = ReturnType<typeof buildReport>;

export function buildReport(input: ReportInput) {
  const { questions, sample, judgments, isRehearsal } = input;

  if (!isRehearsal && sample?.length !== SAMPLE_SIZE) {
    throw new Error(`Falta a amostra de ${SAMPLE_SIZE} textos do usuário.`);
  }

  const scored = scoreAll(input);
  const compareGroup = (
    name: string,
    belongs: (question: EvaluationQuestion) => boolean,
  ) => compare(name, questions.filter(belongs), scored, input.rounds);
  const total = compareGroup('total', () => true);
  const [first, second] = TOOL_SELECTIONS;
  const rightIn = (strategy: ToolSelection) =>
    questions
      .map(({ id }) => id)
      .filter((id) => isRight(scored, id, strategy, input.rounds));
  const onlyRight = {
    [first]: rightIn(first).filter((id) => !rightIn(second).includes(id)),
    [second]: rightIn(second).filter((id) => !rightIn(first).includes(id)),
  } as Record<ToolSelection, string[]>;
  const pValue = mcNemar(onlyRight[first].length, onlyRight[second].length);
  const agreement = sample && agreementOf(sample, judgments);
  const decision = decide(total, pValue);
  const noWinnerReasons = [
    ...(isRehearsal ? ['é um ensaio, sem todas as perguntas ou rodadas'] : []),
    ...(agreement && agreement.agreed < MIN_AGREEMENT
      ? ['as notas do juiz não são confiáveis']
      : []),
    ...decision.reasons,
  ];

  return {
    isRehearsal,
    total,
    groups: [
      ...(['reference', 'others'] as const).map((name) =>
        compareGroup(
          name,
          ({ origin }) => (origin === 'reference') === (name === 'reference'),
        ),
      ),
      ...[...new Set(questions.map(({ category }) => category))].map((name) =>
        compareGroup(name, ({ category }) => category === name),
      ),
    ].filter((group) => group.questions > 0),
    onlyRight,
    pValue,
    agreement,
    winner: noWinnerReasons.length === 0 ? decision.leader : null,
    noWinnerReasons,
    divergences: scored
      .filter(
        ({ execution, judgment, numeric }) =>
          execution.text !== null &&
          numeric !== null &&
          numeric !== judgment.correct,
      )
      .map(({ execution, judgment, numeric }) => ({
        questionId: execution.questionId,
        judge: judgment.correct,
        numeric,
        text: execution.text,
        reason: judgment.reason,
      })),
  };
}

function scoreAll({
  executions,
  questions,
  judgments,
  key,
  currentYear,
}: ReportInput): Scored[] {
  const questionOf = new Map(questions.map((item) => [item.id, item]));
  const judgmentById = new Map(judgments.map((item) => [item.id, item]));
  const judgmentOf = new Map(
    Object.entries(key.texts).flatMap(([id, keys]) =>
      keys.map((executed) => [executed, judgmentById.get(id)] as const),
    ),
  );

  return executions.map((execution) => {
    const question = questionOf.get(execution.questionId)!;
    const { numeric, settled } = scoreText(question, execution);
    const judgment = settled ?? judgmentOf.get(executionKey(execution));

    if (!judgment) {
      throw new Error(`Texto sem julgamento: ${executionKey(execution)}`);
    }

    return {
      execution,
      selection: scoreSelection(question, execution, currentYear),
      judgment,
      numeric,
      isCorrect: isFactual(judgment) && numeric !== false,
      tokens: sum(
        execution.calls.map(
          ({ inputTokens, outputTokens }) =>
            (inputTokens ?? 0) + (outputTokens ?? 0),
        ),
      ),
    };
  });
}

function isFactual({ correct, severeError }: TextJudgment) {
  return correct && severeError === null;
}

/** Certa em mais da metade das rodadas: 2 de 3. */
function isRight(
  scored: Scored[],
  questionId: string,
  strategy: ToolSelection,
  rounds: number,
) {
  return correctRounds(scored, questionId, strategy).length > rounds / 2;
}

function correctRounds(
  scored: Scored[],
  questionId: string,
  strategy: ToolSelection,
) {
  return scored.filter(
    ({ execution, isCorrect }) =>
      isCorrect &&
      execution.questionId === questionId &&
      execution.strategy === strategy,
  );
}

function compare(
  name: string,
  questions: EvaluationQuestion[],
  scored: Scored[],
  rounds: number,
): Comparison {
  const ids = questions.map(({ id }) => id);
  const own = scored.filter(({ execution }) =>
    ids.includes(execution.questionId),
  );
  const shared = ids.filter((id) =>
    TOOL_SELECTIONS.every((strategy) => isRight(own, id, strategy, rounds)),
  );
  const summaries = Object.fromEntries(
    TOOL_SELECTIONS.map((strategy) => [
      strategy,
      summarize(own, ids, shared, strategy, rounds),
    ]),
  ) as Record<ToolSelection, Summary>;
  const efficiencies = TOOL_SELECTIONS.flatMap(
    (strategy) => summaries[strategy].efficiency ?? [],
  );

  TOOL_SELECTIONS.forEach((strategy) => {
    summaries[strategy].index = indexOf(summaries[strategy], efficiencies);
  });

  return {
    name,
    questions: ids.length,
    sharedQuestions: shared.length,
    ...summaries,
  };
}

function summarize(
  scored: Scored[],
  ids: string[],
  shared: string[],
  strategy: ToolSelection,
  rounds: number,
): Summary {
  const own = scored.filter(({ execution }) => execution.strategy === strategy);

  const rate = (test: (item: Scored) => boolean) =>
    own.filter(test).length / own.length;
  const chosen = (field: keyof SelectionScore) =>
    rate(({ selection }) => selection[field]);
  const withNumber = own.filter(({ numeric }) => numeric !== null);
  const latencies = own.map(({ execution }) => execution.latencyMs);
  const perQuestion = (valueOf: (item: Scored) => number) =>
    shared.map((id) => median(correctRounds(own, id, strategy).map(valueOf)));

  return {
    correctQuestions: ids.filter((id) => isRight(own, id, strategy, rounds))
      .length,
    severeQuestions: new Set(
      own
        .filter(({ judgment }) => judgment.severeError !== null)
        .map(({ execution }) => execution.questionId),
    ).size,
    rates: {
      validPlan: chosen('validPlan'),
      rightPlan: chosen('rightPlan'),
      rightTools: chosen('rightTools'),
      rightArguments: chosen('rightArguments'),
      missingTool: chosen('missingTool'),
      extraTool: chosen('extraTool'),
      inventedFilter: chosen('inventedFilter'),
      inventedFilterApplied: chosen('inventedFilterApplied'),
      correct: rate(({ isCorrect }) => isCorrect),
      factual: rate(({ judgment }) => isFactual(judgment)),
      numeric:
        withNumber.length === 0
          ? null
          : withNumber.filter(({ numeric }) => numeric).length /
            withNumber.length,
      complete: rate(({ judgment }) => judgment.complete),
      clear: rate(({ judgment }) => judgment.clear),
      noFailure: rate(({ execution }) => execution.failure === null),
    },
    latencyP50Ms: percentile(latencies, 50),
    latencyP95Ms: percentile(latencies, 95),
    tokens: mean(own.map(({ tokens }) => tokens)),
    modelCalls: mean(own.map(({ execution }) => execution.calls.length)),
    timeouts: own.filter(({ execution }) => execution.failure === 'timeout')
      .length,
    failures: own.filter(({ execution }) => execution.failure !== null).length,
    efficiency:
      shared.length === 0
        ? null
        : {
            latencyMs: percentile(
              perQuestion(({ execution }) => execution.latencyMs),
              50,
            ),
            tokens: mean(perQuestion(({ tokens }) => tokens)),
          },
    index: null,
  };
}

/** A mais rápida e a mais barata levam a parte inteira; a outra, a proporção. */
function indexOf(
  { rates, efficiency }: Summary,
  all: NonNullable<Summary['efficiency']>[],
) {
  if (!efficiency) {
    return null;
  }

  const share = (field: 'latencyMs' | 'tokens') =>
    Math.min(...all.map((item) => item[field])) / efficiency[field];
  const parts: [weight: number, value: number][] = [
    [WEIGHTS.rightPlan, rates.rightPlan],
    [WEIGHTS.factual, rates.factual],
    [WEIGHTS.numeric, rates.numeric ?? 1],
    [WEIGHTS.complete, rates.complete],
    [WEIGHTS.latency, share('latencyMs')],
    [WEIGHTS.tokens, share('tokens')],
    [WEIGHTS.noFailure, rates.noFailure],
  ];

  return sum(parts.map(([weight, value]) => weight * value));
}

function decide(total: Comparison, pValue: number) {
  const [first, second] = TOOL_SELECTIONS;
  const indexes = TOOL_SELECTIONS.map((strategy) => total[strategy].index);

  if (indexes.includes(null)) {
    return {
      leader: null,
      reasons: ['nenhuma pergunta foi acertada pelas duas, e não há índice'],
    };
  }

  const [leader, other] =
    indexes[0]! >= indexes[1]! ? [first, second] : [second, first];
  const reasons: string[] = [];

  if (total[leader].correctQuestions <= total[other].correctQuestions) {
    reasons.push(`${leader} tem o maior índice, mas não acerta mais perguntas`);
  }

  if (pValue >= MAX_P_VALUE) {
    reasons.push('o acaso explica a diferença de perguntas certas');
  }

  if (total[leader].severeQuestions > total[other].severeQuestions) {
    reasons.push(`${leader} tem erro grave em mais perguntas`);
  }

  return { leader, reasons };
}

function agreementOf(sample: SampleAnswer[], judgments: Judgment[]) {
  const byId = new Map(judgments.map((judgment) => [judgment.id, judgment]));
  const agreed = sample.filter(({ id, correct, severeError }) => {
    const judgment = byId.get(id);

    return (
      judgment?.correct === correct &&
      (judgment.severeError !== null) === severeError
    );
  }).length;

  return { agreed, total: sample.length };
}

/** Teste exato bicaudal, com as perguntas que só uma das duas acertou. */
export function mcNemar(onlyFirst: number, onlySecond: number) {
  const total = onlyFirst + onlySecond;
  let ways = 1;
  let tail = 0;

  for (let count = 0; count <= Math.min(onlyFirst, onlySecond); count++) {
    tail += ways;
    ways = (ways * (total - count)) / (count + 1);
  }

  return Math.min(1, (2 * tail) / 2 ** total);
}

/** Pelo posto mais próximo. */
export function percentile(values: number[], percent: number) {
  const sorted = [...values].sort((a, b) => a - b);

  return sorted[Math.ceil((percent / 100) * sorted.length) - 1];
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;

  return (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2;
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const mean = (values: number[]) => sum(values) / values.length;

const NAMES: Record<string, string> = {
  reference: 'Perguntas de referência, que ajustaram o prompt',
  others: 'Outras perguntas',
  simple: 'Simples',
  range: 'Intervalo de anos',
  multiple: 'Mais de um dado',
  inep: 'INEP',
  noPeriod: 'Sem período',
  noData: 'Sem dados',
  ambiguous: 'Ambígua',
  implicitFilter: 'Filtro implícito',
};

const decimal = (value: number, digits = 1) =>
  value.toFixed(digits).replace('.', ',');
const percent = (value: number | null) =>
  value === null ? '-' : `${decimal(value * 100)}%`;
const seconds = (value: number) => `${decimal(value / 1000)} s`;
const indexText = (value: number | null) =>
  value === null ? '-' : decimal(value);

export function renderReport(report: Report) {
  const { total, groups, onlyRight, agreement, winner } = report;
  const isUnreliable = agreement && agreement.agreed < MIN_AGREEMENT;
  const row = (label: string, value: (summary: Summary) => string) =>
    `| ${label} | ${TOOL_SELECTIONS.map((strategy) => value(total[strategy])).join(' | ')} |`;
  const rate = (label: string, field: keyof Summary['rates']) =>
    row(label, ({ rates }) => percent(rates[field]));
  const header = (title: string) => [
    `| ${title} | ${TOOL_SELECTIONS.join(' | ')} |`,
    '| --- | --- | --- |',
  ];
  const of = (count: number) => `${count} de ${total.questions}`;

  return [
    '# Comparação das estratégias de escolha das tools',
    '',
    ...(isUnreliable
      ? [
          `> **Notas não confiáveis:** o usuário concorda com o juiz em ${agreement.agreed} de ${agreement.total} textos, e o mínimo é ${MIN_AGREEMENT}.`,
          '',
        ]
      : []),
    ...(report.isRehearsal ? ['> **Ensaio:** não decide nada.', ''] : []),
    winner
      ? `**Vencedora: ${winner}**`
      : `**Sem vencedora:** ${report.noWinnerReasons.join('; ')}.`,
    '',
    `Diferença de perguntas certas: p = ${decimal(report.pValue, 4)} no teste exato de McNemar.`,
    '',
    ...TOOL_SELECTIONS.map(
      (strategy) =>
        `- Só ${strategy} acertou: ${onlyRight[strategy].join(', ') || 'nenhuma'}`,
    ),
    ...(agreement
      ? [
          `- O usuário concorda com o juiz em ${agreement.agreed} de ${agreement.total} textos.`,
        ]
      : []),
    '',
    ...header('Resposta'),
    row('Perguntas certas', (item) => of(item.correctQuestions)),
    row('Perguntas com erro grave', (item) => of(item.severeQuestions)),
    rate('Respostas certas', 'correct'),
    rate('Certas para o juiz', 'factual'),
    rate('Número e período certos', 'numeric'),
    rate('Completas', 'complete'),
    rate('Claras', 'clear'),
    '',
    ...header('Escolha das tools'),
    rate('Plano certo', 'rightPlan'),
    rate('Tools certas', 'rightTools'),
    rate('Argumentos certos', 'rightArguments'),
    rate('Tool faltando', 'missingTool'),
    rate('Tool a mais', 'extraTool'),
    rate('Filtro inventado pelo modelo', 'inventedFilter'),
    rate('Filtro inventado que chegou à consulta', 'inventedFilterApplied'),
    row('Plano inválido', ({ rates }) => percent(1 - rates.validPlan)),
    '',
    ...header('Custo, em todas as execuções'),
    row('Latência P50', (item) => seconds(item.latencyP50Ms)),
    row('Latência P95', (item) => seconds(item.latencyP95Ms)),
    row('Tokens por pergunta', ({ tokens }) => tokens.toFixed(0)),
    row('Chamadas ao modelo', (item) => decimal(item.modelCalls)),
    row('Timeouts', ({ timeouts }) => String(timeouts)),
    row('Falhas', ({ failures }) => String(failures)),
    '',
    ...header(
      `Eficiência, só nas ${total.sharedQuestions} perguntas que as duas acertaram`,
    ),
    row('Latência', ({ efficiency }) =>
      efficiency ? seconds(efficiency.latencyMs) : '-',
    ),
    row('Tokens', ({ efficiency }) => efficiency?.tokens.toFixed(0) ?? '-'),
    '',
    ...header('Resultado'),
    row('Índice', ({ index }) => indexText(index)),
    '',
    '## Por grupo de perguntas',
    '',
    '| Grupo | Estratégia | Perguntas certas | Com erro grave | Plano certo | Respostas certas | P50 | P95 | Tokens | Chamadas | Timeouts | Falhas | Índice |',
    `|${' --- |'.repeat(13)}`,
    ...groups.flatMap((group) =>
      TOOL_SELECTIONS.map((strategy) => {
        const item = group[strategy];

        return `| ${[
          NAMES[group.name],
          strategy,
          `${item.correctQuestions} de ${group.questions}`,
          item.severeQuestions,
          percent(item.rates.rightPlan),
          percent(item.rates.correct),
          seconds(item.latencyP50Ms),
          seconds(item.latencyP95Ms),
          item.tokens.toFixed(0),
          decimal(item.modelCalls),
          item.timeouts,
          item.failures,
          indexText(item.index),
        ].join(' | ')} |`;
      }),
    ),
    '',
    '## Onde o juiz e o código discordam',
    '',
    ...(report.divergences.length === 0 ? ['Em nenhum texto.'] : []),
    ...report.divergences.map(
      ({ questionId, judge, text, reason }) =>
        `- ${questionId}: ${judge ? 'certa para o juiz, sem o número ou o período do gabarito' : 'errada para o juiz, com o número do gabarito'}. "${text}" Juiz: ${reason}`,
    ),
    '',
  ].join('\n');
}
