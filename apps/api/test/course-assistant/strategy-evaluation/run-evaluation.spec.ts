import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { EnvService } from '@/infra/env/env.service';
import { OllamaLanguageModel } from '@/infra/language-model/ollama-language-model';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { makeCourseQuestionAnswerer } from '../make-course-question-answerer';
import { appendExecution, assertOutsideGit } from './evaluation-files';
import { startFakeOllama } from './fake-ollama';
import { OllamaControl } from './ollama-control';
import { OllamaRecorder } from './ollama-recorder';
import { type Execution, makeAsk, runEvaluation } from './run-evaluation';

const QUESTION = {
  id: 'Q01',
  question: 'Quantos TCCs foram defendidos em 2024?',
};
const TEXT = 'Foram defendidos 16 TCCs em 2024.';
/** O use case abre todo texto com esta frase. */
const SHOWN =
  'Com base nos dados do sistema, podemos inferir que foram defendidos 16 TCCs em 2024.';

describe('Strategy evaluation', () => {
  let ollama: Awaited<ReturnType<typeof startFakeOllama>>;
  let recorder: OllamaRecorder;
  let assistant: ReturnType<typeof makeCourseQuestionAnswerer>;
  let saved: Execution[];

  beforeEach(async () => {
    ollama = await startFakeOllama();
    recorder = new OllamaRecorder();
    saved = [];
    await setUp();
  });

  afterEach(async () => {
    await recorder.stop();
    await ollama.stop();
  });

  /** O use case e o adaptador de verdade, com o Ollama de mentira. */
  async function setUp(timeLimitInMs = 5_000) {
    await recorder.stop();
    const env: Record<string, string> = {
      LLM_BASE_URL: await recorder.start(ollama.url),
      LLM_MODEL: 'gemma',
    };
    const model = new OllamaLanguageModel({
      get: (key: string) => env[key],
    } as EnvService);

    assistant = makeCourseQuestionAnswerer({ timeLimitInMs });
    Object.assign(assistant.languageModel, {
      generate: model.generate.bind(model),
      callTools: model.callTools.bind(model),
      write: model.write.bind(model),
    });
    assistant.repositories.works.courseCompletionWorkData.push(
      makeCourseCompletionWorkData({
        year: 2024,
        semester: 'first',
        defenses: 16,
      }),
    );
    ollama.state.answer = ({ tools, format }) => {
      if (tools) {
        return {
          content: '',
          tool_calls: [
            {
              function: {
                name: 'get_completion_work',
                arguments: { yearFrom: 2024, yearTo: 1999, semester: null },
              },
            },
          ],
        };
      }

      return format
        ? {
            content:
              '{"calls":[{"tool":"get_completion_work","yearFrom":2024,"yearTo":1999}]}',
          }
        : { content: TEXT, thinking: 'raciocínio' };
    };
  }

  const run = () =>
    runEvaluation({
      questions: [QUESTION],
      rounds: 1,
      ...UNCHANGED,
      control: new OllamaControl(ollama.url, 'gemma'),
      recorder,
      ask: makeAsk({
        assistant: assistant.sut,
        catalog: assistant.catalog,
        courseId: assistant.courseId,
      }),
      save: (execution) => {
        saved.push(execution);
      },
    });

  it('EVAL-04 asks both strategies the same question, with the same model and temperature 0', async () => {
    await run();

    expect(saved.map(({ questionId, strategy, text }) => [questionId, strategy, text])).toEqual([
      ['Q01', 'structured_output', SHOWN],
      ['Q01', 'function_calling', SHOWN],
    ]);
    expect(ollama.state.chats).toHaveLength(4);
    ollama.state.chats.forEach(({ model, options }) => {
      expect(model).toBe('gemma');
      expect(options).toMatchObject({ temperature: 0, num_ctx: 8192 });
    });

    const [structured, , native] = ollama.state.chats;
    expect(structured.format).toBeDefined();
    expect(structured.tools).toBeUndefined();
    expect(native.tools).toBeDefined();
    expect(native.format).toBeUndefined();
    expect(structured.messages[1]).toEqual(native.messages[1]);
  });

  it('EVAL-04 gives both strategies the same time limit', async () => {
    await setUp(150);
    ollama.state.answer = () => null;

    await run();

    expect(saved.map(({ failure, status }) => [failure, status])).toEqual([
      ['timeout', null],
      ['timeout', null],
    ]);
    saved.forEach(({ latencyMs, calls }) => {
      expect(latencyMs).toBeGreaterThanOrEqual(140);
      expect(latencyMs).toBeLessThan(1_000);
      expect(calls).toMatchObject([
        { kind: 'selection', status: null, inputTokens: null, message: null },
      ]);
    });
  });

  it('EVAL-06 unloads and loads the model before each strategy answers', async () => {
    await run();

    expect(ollama.state.events).toEqual([
      ...['unload', 'load', 'chat', 'chat'],
      ...['unload', 'load', 'chat', 'chat'],
    ]);
  });

  it('EVAL-06 leaves the load time out of the latency', async () => {
    const now = vi.spyOn(performance, 'now');
    let clock = 0;
    now.mockImplementation(() => clock);

    await runEvaluation({
      questions: [QUESTION],
      rounds: 1,
      ...UNCHANGED,
      control: {
        isUp: async () => true,
        reset: async () => {
          clock += 50_000;

          return 1_400;
        },
      },
      recorder: {
        take: async () => [
          { ...emptyCall, loadMs: 900 },
          { ...emptyCall, loadMs: 1_100 },
          { ...emptyCall, loadMs: null },
        ],
      },
      ask: async () => {
        clock += 10_000;

        return {
          status: 'answered',
          text: TEXT,
          consultedData: [],
          failure: null,
          effective: [],
          toolResults: [],
        };
      },
      save: (execution) => {
        saved.push(execution);
      },
    });
    now.mockRestore();

    expect(saved.map(({ latencyMs }) => latencyMs)).toEqual([8_000, 8_000]);
  });

  it('EVAL-10 records the plan, the answer, the data, the tokens and the times', async () => {
    await run();

    expect(saved[1]).toMatchObject({
      round: 1,
      questionId: 'Q01',
      strategy: 'function_calling',
      position: 2,
      rawCalls: [
        {
          name: 'get_completion_work',
          arguments: { yearFrom: 2024, yearTo: 1999, semester: null },
        },
      ],
      // 1999 não está na pergunta: o ToolRunner tirou.
      effective: [{ tool: 'get_completion_work', filters: { yearFrom: 2024 } }],
      status: 'answered',
      text: SHOWN,
      failure: null,
      calls: [
        {
          kind: 'selection',
          status: 200,
          doneReason: 'stop',
          inputTokens: 1615,
          outputTokens: 20,
          loadMs: 900,
          promptMs: 6_400,
          outputMs: 1_500,
        },
        { kind: 'writing', message: { content: TEXT, thinking: 'raciocínio' } },
      ],
    });
    expect(saved[1].effective[0].filters.yearTo).toBeUndefined();
    expect(saved[1].consultedData[0].period).toContain('2024');
    expect(saved[1].toolResults).toEqual([
      expect.stringContaining('"tccDefenses_defesas":16'),
    ]);
    expect(saved[1].calls[0].wallMs).toBeGreaterThan(0);
    expect(saved[0].rawCalls).toEqual([
      {
        name: 'get_completion_work',
        arguments: { yearFrom: 2024, yearTo: 1999 },
      },
    ]);
  });

  it('EVAL-10 records an unreadable plan as a failure with no calls', async () => {
    ollama.state.answer = () => ({ content: '{"calls":[' });

    await run();

    expect(saved[0]).toMatchObject({
      rawCalls: null,
      effective: [],
      failure: 'invalidJson',
      status: null,
      text: null,
    });
  });

  it('EVAL-10 records that a question refused by the code called no model', async () => {
    await runEvaluation({
      questions: [QUESTION],
      rounds: 1,
      ...UNCHANGED,
      control: { reset: async () => 1_400, isUp: async () => true },
      recorder: { take: async () => [] },
      ask: async () => ({
        status: 'individual',
        text: 'Só dados agregados.',
        consultedData: [],
        failure: null,
        effective: [],
        toolResults: [],
      }),
      save: (execution) => {
        saved.push(execution);
      },
    });

    expect(saved[0]).toMatchObject({ rawCalls: [], calls: [] });
  });

  it('EVAL-10 writes one line per execution', async () => {
    await run();
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'eval-')), 'e.jsonl');

    saved.forEach((execution) => appendExecution(file, execution));

    const lines = readFileSync(file, 'utf8').trimEnd().split('\n');
    expect(lines.map((line) => (JSON.parse(line) as Execution).strategy)).toEqual([
      'structured_output',
      'function_calling',
    ]);
  });

  it('EVAL-10 refuses an output folder that git would publish', () => {
    const root = path.resolve(__dirname, '../../../../..');

    expect(() =>
      assertOutsideGit(path.join(root, '.specs/features/x/runs/y')),
    ).not.toThrow();
    expect(() => assertOutsideGit(path.join(root, 'docs/runs'))).toThrow(
      'docs/runs',
    );
  });
});

/** Nada foi gravado antes, e nem os dados nem a GPU mudam. */
const UNCHANGED = {
  done: [],
  sizeVram: 1_400,
  fingerprint: 'dados',
  readFingerprint: async () => 'dados',
};

const emptyCall = {
  kind: 'writing' as const,
  wallMs: 0,
  status: 200,
  doneReason: 'stop',
  inputTokens: 1,
  outputTokens: 1,
  loadMs: 0,
  promptMs: 0,
  outputMs: 0,
  message: {},
};
