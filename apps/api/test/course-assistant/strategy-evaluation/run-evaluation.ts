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
import type {
  AnswerCourseQuestionUseCase,
  WritingFailure,
} from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { AssistantUnavailableError } from '@/domain/application/use-cases/errors/assistant-unavailable-error';
import type { RecordedCall } from './ollama-recorder';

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
  control: { reset(): Promise<number> };
  recorder: { take(): Promise<RecordedCall[]> };
  ask: Ask;
  save: (execution: Execution) => void;
}

export async function runEvaluation({
  questions,
  rounds,
  control,
  recorder,
  ask,
  save,
}: EvaluationSetup) {
  for (let round = 1; round <= rounds; round++) {
    for (const { id, question } of questions) {
      for (const [index, strategy] of TOOL_SELECTIONS.entries()) {
        await control.reset();
        const start = performance.now();
        const outcome = await ask(question, strategy);
        const totalMs = performance.now() - start;
        const calls = await recorder.take();

        save({
          round,
          questionId: id,
          strategy,
          position: index + 1,
          rawCalls: rawCallsOf(calls.at(0), strategy),
          ...outcome,
          latencyMs: calls.reduce(
            (latency, { loadMs }) => latency - (loadMs ?? 0),
            totalMs,
          ),
          calls,
        });
      }
    }
  }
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

  catalog.tools.forEach((tool) => {
    const run = tool.run.bind(tool);

    tool.run = (request) => {
      const { filters, indicator } = request;
      effective.push({ tool: tool.name, filters, indicator });

      return run(request);
    };
  });

  return async (question, toolSelection) => {
    effective = [];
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
