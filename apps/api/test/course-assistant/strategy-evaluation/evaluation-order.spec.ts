import type { ToolSelection } from '@/domain/application/assistant-tools/tool-planner';
import type { RecordedCall } from './ollama-recorder';
import { type Execution, runEvaluation } from './run-evaluation';

const QUESTIONS = ['Q01', 'Q02', 'Q03', 'Q04'].map((id) => ({
  id,
  question: `Pergunta ${id}?`,
}));

/** Uma avaliação sem Ollama nem banco, que pode ser interrompida e retomada. */
function makeEvaluation() {
  const state = {
    saved: [] as Execution[],
    asked: [] as string[],
    running: 0,
    mostRunning: 0,
    sizeVram: 1_000,
    /** Quanto o modelo leva para ler os 1000 tokens de cada escolha. */
    promptMs: 4_000,
    isUp: true,
    failure: null as Execution['failure'],
    fingerprints: ['dados'],
    /** Interrompe ao chegar nesta quantidade de perguntas feitas. */
    stopAt: Infinity,
  };
  const run = (rounds = 3) =>
    runEvaluation({
      questions: QUESTIONS,
      rounds,
      done: [...state.saved],
      sizeVram: 1_000,
      fingerprint: 'dados',
      readFingerprint: async () =>
        state.fingerprints.length > 1
          ? state.fingerprints.shift()!
          : state.fingerprints[0],
      control: {
        reset: async () => state.sizeVram,
        isUp: async () => state.isUp,
      },
      recorder: { take: async () => [readingIn(state.promptMs)] },
      ask: async (question: string, strategy: ToolSelection) => {
        if (state.asked.length === state.stopAt) {
          throw new Error('interrompida');
        }

        state.asked.push(`${question} ${strategy}`);
        state.mostRunning = Math.max(state.mostRunning, ++state.running);
        await Promise.resolve();
        state.running--;

        return {
          status: 'answered',
          text: 'texto',
          consultedData: [],
          failure: state.failure,
          effective: [],
          toolResults: [],
        };
      },
      save: (execution) => {
        state.saved.push(execution);
      },
    });

  return { state, run };
}

const readingIn = (promptMs: number): RecordedCall => ({
  kind: 'selection',
  wallMs: promptMs,
  status: 200,
  doneReason: 'stop',
  inputTokens: 1_000,
  outputTokens: 10,
  loadMs: 0,
  promptMs,
  outputMs: 0,
  message: { content: '{"calls":[]}' },
});

const keyOf = ({ round, questionId, strategy }: Execution) =>
  `${round} ${questionId} ${strategy}`;

describe('Evaluation order', () => {
  it('EVAL-07 alternates who answers first, by question and by round', async () => {
    const { state, run } = makeEvaluation();

    await run(2);

    const first = state.saved
      .filter(({ position }) => position === 1)
      .map(({ round, questionId, strategy }) => [round, questionId, strategy]);
    expect(first).toEqual([
      [1, 'Q01', 'structured_output'],
      [1, 'Q02', 'function_calling'],
      [1, 'Q03', 'structured_output'],
      [1, 'Q04', 'function_calling'],
      [2, 'Q01', 'function_calling'],
      [2, 'Q02', 'structured_output'],
      [2, 'Q03', 'function_calling'],
      [2, 'Q04', 'structured_output'],
    ]);
    expect(new Set(state.saved.map(keyOf)).size).toBe(16);
  });

  it('EVAL-07 never has two questions running', async () => {
    const { state, run } = makeEvaluation();

    await run();

    expect(state.saved).toHaveLength(24);
    expect(state.mostRunning).toBe(1);
  });

  it('EVAL-09 goes on from the first missing execution, repeating none', async () => {
    const whole = makeEvaluation();
    await whole.run();
    const { state, run } = makeEvaluation();
    state.stopAt = 5;

    await expect(run()).rejects.toThrow('interrompida');
    expect(state.saved).toHaveLength(5);
    state.stopAt = Infinity;
    await run();

    expect(state.asked).toEqual(whole.state.asked);
    expect(state.saved.map(keyOf)).toEqual(whole.state.saved.map(keyOf));
    expect(state.saved.map(({ position }) => position)).toEqual(
      whole.state.saved.map(({ position }) => position),
    );
  });

  it('EVAL-09 stops without recording when the Ollama is down', async () => {
    const { state, run } = makeEvaluation();
    state.failure = 'unavailable';
    state.isUp = false;

    await expect(run()).rejects.toThrow('Ollama');
    expect(state.saved).toEqual([]);
  });

  it('EVAL-10 records a failure of a running Ollama', async () => {
    const { state, run } = makeEvaluation();
    state.failure = 'unavailable';

    await run(1);

    expect(state.saved).toHaveLength(8);
    expect(state.saved[0].failure).toBe('unavailable');
  });

  it('EVAL-06 stops when less of the model fits in the GPU than at the start', async () => {
    const { state, run } = makeEvaluation();
    state.sizeVram = 899;

    await expect(run()).rejects.toThrow('GPU');
    expect(state.saved).toEqual([]);

    state.sizeVram = 900;
    await run(1);
    expect(state.saved).toHaveLength(8);
  });

  it('EVAL-06 stops without recording when the machine got slower, and goes on when it recovers', async () => {
    const { state, run } = makeEvaluation();
    state.stopAt = 5;
    await expect(run()).rejects.toThrow('interrompida');

    // Sem carregador, o notebook leu os prompts cinco vezes mais devagar.
    state.stopAt = Infinity;
    state.promptMs = 20_000;
    await expect(run()).rejects.toThrow('mais devagar');
    expect(state.saved).toHaveLength(5);

    state.promptMs = 4_400;
    await run();
    expect(state.saved).toHaveLength(24);
  });

  it('EVAL-08 is valid when the course data stay the same', async () => {
    expect(await makeEvaluation().run(1)).toEqual({ valid: true });
  });

  it('EVAL-08 is invalid when the course data changed by the end', async () => {
    const { state, run } = makeEvaluation();
    state.fingerprints = ['dados', 'outros'];

    expect(await run(1)).toEqual({ valid: false });
    expect(state.saved).toHaveLength(8);
  });

  it('EVAL-08 is invalid, and asks nothing, when the data changed before it is resumed', async () => {
    const { state, run } = makeEvaluation();
    state.fingerprints = ['outros'];

    expect(await run(1)).toEqual({ valid: false });
    expect(state.asked).toEqual([]);
  });
});
