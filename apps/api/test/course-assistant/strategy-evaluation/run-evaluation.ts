import type {
  AssistantAnswer,
  ConsultedData,
} from '@/domain/application/assistant-tools/assistant-answer';
import type { ToolFilters } from '@/domain/application/assistant-tools/assistant-tool';
import type { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import {
  TOOL_SELECTIONS,
  type ToolSelection,
} from '@/domain/application/assistant-tools/tool-planner';
import { toModelJson } from '@/domain/application/assistant-tools/tool-result';
import type {
  AnswerCourseQuestionUseCase,
  WritingFailure,
} from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { AssistantUnavailableError } from '@/domain/application/use-cases/errors/assistant-unavailable-error';
import type { OllamaControl } from './ollama-control';
import type { RecordedCall } from './ollama-recorder';

const MIN_VRAM_SHARE = 0.9;
const MIN_SPEED_SHARE = 0.75;

interface RawCall {
  name: unknown;
  arguments: unknown;
}

interface Outcome {
  /** null quando o modelo falhou já na escolha das tools. */
  status: AssistantAnswer['status'] | null;
  text: string | null;
  consultedData: ConsultedData[];
  failure: WritingFailure | null;
  /** O resultado de cada tool, em JSON, como o modelo o recebe. */
  toolResults: string[];
  /** O que chegou à consulta, depois do ToolRunner. */
  effective: { tool: string; filters: ToolFilters; indicator?: string }[];
}

/** Uma pergunta respondida por uma estratégia, numa rodada. */
export interface Execution extends Outcome {
  round: number;
  questionId: string;
  strategy: ToolSelection;
  /** 1 para quem respondeu primeiro. */
  position: number;
  /** O que o modelo escolheu. null quando não deu para ler. */
  rawCalls: RawCall[] | null;
  /** Sem o tempo de carregar o modelo. */
  latencyMs: number;
  calls: RecordedCall[];
}

type Ask = (question: string, strategy: ToolSelection) => Promise<Outcome>;

interface EvaluationSetup {
  questions: { id: string; question: string }[];
  rounds: number;
  /** O que já foi gravado antes de uma interrupção. */
  done: Execution[];
  /** Quanto do modelo estava na GPU no começo. */
  sizeVram: number;
  /** Os dados do curso no começo, e como lê-los de novo. */
  fingerprint: string;
  readFingerprint: () => Promise<string>;
  control: Pick<OllamaControl, 'reset' | 'isUp'>;
  recorder: { take(): Promise<RecordedCall[]> };
  ask: Ask;
  save: (execution: Execution) => void;
}

/** Inválida quando os dados do curso mudaram do começo ao fim. */
export async function runEvaluation({
  questions,
  rounds,
  done,
  sizeVram,
  fingerprint,
  readFingerprint,
  control,
  recorder,
  ask,
  save,
}: EvaluationSetup): Promise<{ valid: boolean }> {
  if ((await readFingerprint()) !== fingerprint) {
    return { valid: false };
  }

  const doneKeys = new Set(done.map(executionKey));
  const missing = planExecutions(questions, rounds).filter(
    (planned) => !doneKeys.has(executionKey(planned)),
  );

  const speeds = done.flatMap(({ calls }) => readingSpeed(calls) ?? []);

  for (const { question, ...planned } of missing) {
    // Depois de suspender a máquina, o modelo pode voltar só na CPU.
    if ((await control.reset()) < sizeVram * MIN_VRAM_SHARE) {
      throw new Error('O modelo ocupa menos da GPU que no começo.');
    }

    const start = performance.now();
    const outcome = await ask(question, planned.strategy);
    const totalMs = performance.now() - start;
    const calls = await recorder.take();

    if (outcome.failure === 'unavailable' && !(await control.isUp())) {
      throw new Error('O Ollama parou de responder.');
    }

    // Na bateria, ou depois de suspender, a máquina fica bem mais lenta.
    const speed = readingSpeed(calls);

    if (speed !== null) {
      if (speeds.length > 0 && speed < median(speeds) * MIN_SPEED_SHARE) {
        throw new Error('O modelo está lendo bem mais devagar que antes.');
      }

      speeds.push(speed);
    }

    save({
      ...planned,
      rawCalls: rawCallsOf(calls.at(0), planned.strategy),
      ...outcome,
      latencyMs: calls.reduce(
        (latency, { loadMs }) => latency - (loadMs ?? 0),
        totalMs,
      ),
      calls,
    });
  }

  return { valid: (await readFingerprint()) === fingerprint };
}

/** Tokens por ms na escolha das tools, sempre lida sem cache. */
function readingSpeed([selection]: RecordedCall[]) {
  return selection?.inputTokens && selection.promptMs
    ? selection.inputTokens / selection.promptMs
    : null;
}

export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = (sorted.length - 1) / 2;

  return (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2;
}

type ExecutionKey = Pick<Execution, 'round' | 'questionId' | 'strategy'>;

export function executionKey({ round, questionId, strategy }: ExecutionKey) {
  return `${round}:${questionId}:${strategy}`;
}

/** A ordem alterna por pergunta e por rodada, e é sempre a mesma. */
function planExecutions(
  questions: EvaluationSetup['questions'],
  rounds: number,
) {
  return Array.from({ length: rounds }, (_, index) => index + 1).flatMap(
    (round) =>
      questions.flatMap(({ id, question }, index) => {
        const number = index + 1;
        const order =
          (round + number) % 2 === 0
            ? TOOL_SELECTIONS
            : [...TOOL_SELECTIONS].reverse();

        return order.map((strategy, position) => ({
          round,
          questionId: id,
          question,
          strategy,
          position: position + 1,
        }));
      }),
  );
}

/** Pergunta ao use case e anota os filtros que cada tool recebeu. */
export function makeAsk({
  assistant,
  catalog,
  courseId,
}: {
  assistant: AnswerCourseQuestionUseCase;
  catalog: AssistantToolCatalog;
  courseId: string;
}): Ask {
  let effective: Outcome['effective'] = [];
  let toolResults: string[] = [];

  catalog.tools.forEach((tool) => {
    const run = tool.run.bind(tool);

    tool.run = async (request) => {
      const { filters, indicator } = request;
      effective.push({ tool: tool.name, filters, indicator });
      const result = await run(request);
      toolResults.push(toModelJson(result));

      return result;
    };
  });

  return async (question, toolSelection) => {
    effective = [];
    toolResults = [];
    const { value } = await assistant.execute({
      courseId,
      question,
      toolSelection,
    });

    if (value instanceof AssistantUnavailableError) {
      return {
        status: null,
        text: null,
        consultedData: [],
        failure: value.reason,
        toolResults,
        effective,
      };
    }

    if (value instanceof Error) {
      throw value;
    }

    const { status, text, consultedData } = value.answer;

    return {
      status,
      text,
      consultedData,
      failure: value.writingFailure,
      toolResults,
      effective,
    };
  };
}

function rawCallsOf(
  selection: RecordedCall | undefined,
  strategy: ToolSelection,
): RawCall[] | null {
  // O código respondeu sozinho, sem perguntar ao modelo.
  if (!selection) {
    return [];
  }

  const message = selection.message as {
    content?: string;
    tool_calls?: { function: RawCall }[];
  } | null;

  if (!message) {
    return null;
  }

  if (strategy === 'function_calling') {
    return (message.tool_calls ?? []).map(({ function: call }) => ({
      name: call.name,
      arguments: call.arguments,
    }));
  }

  try {
    const { calls } = JSON.parse(message.content ?? '') as {
      calls: { tool: unknown }[];
    };

    return calls.map(({ tool, ...args }) => ({ name: tool, arguments: args }));
  } catch {
    return null;
  }
}
