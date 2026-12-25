import type { Execution } from './run-evaluation';
import {
  type Batch,
  JUDGE_ARGUMENTS,
  judgeBatch,
  parseJudgments,
  prepareBatches,
  prepareSample,
  readSample,
} from './judging';
import { makeExecution } from './make-execution';

const QUESTIONS = Array.from({ length: 50 }, (_, index) => ({
  id: `Q${String(index + 1).padStart(2, '0')}`,
  question: `Pergunta ${index + 1}?`,
  refusal: 'wrong' as const,
  expected: `Gabarito ${index + 1}`,
  accepted: [{ numbers: [16], years: [2024] }],
}));

const judgment = (id: string, change: object = {}) => ({
  ...{ id, correct: true, complete: true, clear: true },
  ...{ severeError: null, reason: 'Igual ao gabarito.' },
  ...change,
});

/** Uma resposta diferente por pergunta. */
const answers = (count: number) =>
  QUESTIONS.slice(0, count).map(({ id }) =>
    makeExecution({ questionId: id, text: `Resposta da ${id}.` }),
  );

const prepare = (executions: Execution[], seed = 1) =>
  prepareBatches(executions, QUESTIONS, seed);

describe('Judging', () => {
  it('EVAL-14 shows the judge only the question, the expected answer, the data and the text', () => {
    const { batches } = prepare([
      makeExecution({ strategy: 'function_calling', round: 3 }),
    ]);

    expect(batches).toEqual([
      [
        {
          id: expect.any(String),
          question: 'Pergunta 1?',
          expected: 'Gabarito 1',
          consultedData: makeExecution().consultedData,
          modelData: [
            { records: [{ year: 2024, semestersWithRecords: ['first'] }] },
          ],
          text: 'Houve 16 defesas em 2024.',
        },
      ],
    ]);
    expect(JSON.stringify(batches)).not.toMatch(
      /function_calling|structured_output|round|latency|rawCalls|Q01/,
    );
  });

  it('EVAL-14 judges the same text of the same question once', () => {
    const { batches, key } = prepare([
      makeExecution(),
      makeExecution({ strategy: 'function_calling' }),
      makeExecution({ round: 2 }),
      makeExecution({ text: 'Houve 14 defesas em 2024.' }),
      makeExecution({ questionId: 'Q02' }),
    ]);

    expect(batches.flat()).toHaveLength(3);
    const shared = batches
      .flat()
      .find(
        ({ question, text }) =>
          question === 'Pergunta 1?' && text.includes('16'),
      )!;
    expect(key.texts[shared.id]).toEqual([
      '1:Q01:structured_output',
      '1:Q01:function_calling',
      '2:Q01:structured_output',
    ]);
  });

  it('EVAL-14 joins the data consulted for the same text, without repeating', () => {
    const [own] = makeExecution().consultedData;
    const other = { ...own, period: '2023' };
    const { batches } = prepare([
      makeExecution(),
      makeExecution({ round: 2, consultedData: [own, other] }),
    ]);

    expect(batches[0][0].consultedData).toEqual([own, other]);
  });

  it('EVAL-14 shuffles the texts, always in the same way for the same seed', () => {
    const order = (seed: number) =>
      prepare(answers(50), seed)
        .batches.flat()
        .map(({ question }) => question);
    const written = QUESTIONS.map(({ question }) => question);

    expect(order(1)).not.toEqual(written);
    expect([...order(1)].sort()).toEqual([...written].sort());
    expect(order(1)).toEqual(order(1));
    expect(order(1)).not.toEqual(order(2));
    expect(prepare(answers(50)).batches.map(({ length }) => length)).toEqual([
      20, 20, 10,
    ]);
  });

  it('EVAL-13 does not send the judge what the code already settled', () => {
    expect(
      prepare([
        makeExecution({ text: null, failure: 'rejected' }),
        makeExecution({ status: 'inconclusive', round: 2 }),
      ]).batches,
    ).toEqual([]);
  });

  it('EVAL-14 gives the judge no tool, setting or memory to find the strategy with', () => {
    const valueOf = (option: string) =>
      JUDGE_ARGUMENTS[JUDGE_ARGUMENTS.indexOf(option) + 1];

    expect(valueOf('--tools')).toBe('');
    expect(valueOf('--setting-sources')).toBe('');
    expect(valueOf('--model')).toBe('claude-opus-5-6');
    expect(JUDGE_ARGUMENTS).toContain('--strict-mcp-config');
    expect(JUDGE_ARGUMENTS).toContain('--no-session-persistence');
  });

  describe('judgments', () => {
    let batch: Batch;

    beforeEach(() => {
      [batch] = prepare(answers(2)).batches;
    });

    it('EVAL-15 records correct, complete, clear and the severe error of each text', () => {
      const judgments = [
        judgment(batch[0].id),
        judgment(batch[1].id, {
          ...{ correct: false, complete: false, clear: false },
          severeError: 'falseNumber',
        }),
      ];

      expect(parseJudgments(batch, { judgments })).toEqual(judgments);
    });

    it.each(['falseNumber', 'inepVerdict', 'personalData'])(
      'EVAL-15 knows the severe error %s',
      (severeError) => {
        const judgments = batch.map(({ id }) => judgment(id, { severeError }));

        expect(parseJudgments(batch, { judgments })[0].severeError).toBe(
          severeError,
        );
      },
    );

    it('EVAL-15 refuses a missing, repeated or unknown text', () => {
      const [first, second] = batch.map(({ id }) => judgment(id));

      [
        [first],
        [first, first],
        [first, second, judgment('outro')],
        [first, judgment('outro')],
      ].forEach((judgments) =>
        expect(() => parseJudgments(batch, { judgments })).toThrow(),
      );
    });

    it('EVAL-15 refuses an incomplete judgment', () => {
      const judgments = batch.map(({ id }) =>
        judgment(id, { complete: undefined }),
      );

      expect(() => parseJudgments(batch, { judgments })).toThrow();
    });

    it('EVAL-15 asks once more when the judge answers badly', async () => {
      const judgments = batch.map(({ id }) => judgment(id));
      const answers = [{ judgments: [] }, { judgments }];

      expect(await judgeBatch(batch, async () => answers.shift())).toEqual(
        judgments,
      );
      await expect(
        judgeBatch(batch, async () => ({ judgments: [] })),
      ).rejects.toThrow();
    });
  });

  describe('sample', () => {
    const { batches } = prepare(answers(50));
    const sample = prepareSample(batches, 1);
    const fill = (text: string, correct = 'sim', severe = 'não') =>
      text
        .replaceAll('Correta (sim/não):', `Correta (sim/não): ${correct}`)
        .replaceAll('Erro grave (sim/não):', `Erro grave (sim/não): ${severe}`);

    it('EVAL-16 gives the user 20 texts to check, without any score', () => {
      expect(sample.match(/^## /gm)).toHaveLength(20);
      expect(sample.match(/^Correta \(sim\/não\):$/gm)).toHaveLength(20);
      expect(sample.match(/^Erro grave \(sim\/não\):$/gm)).toHaveLength(20);
      expect(sample).toMatch(/Gabarito \d+/);
      expect(sample).toMatch(/Resposta da Q\d+/);
      expect(sample).toContain('Defesas: 16');
      expect(sample).toContain('Em 2024 só há registro do 1º semestre.');
      expect(sample).not.toMatch(/function_calling|structured_output/);
    });

    it('EVAL-16 reads what the user filled', () => {
      const answers = readSample(fill(sample, 'Sim', 'NAO'));

      expect(answers).toHaveLength(20);
      expect(answers[0]).toEqual({
        id: expect.any(String),
        correct: true,
        severeError: false,
      });
      const ids = batches.flat().map(({ id }) => id);
      answers.forEach(({ id }) => expect(ids).toContain(id));
    });

    it('EVAL-16 refuses a sample with an empty or unreadable field', () => {
      expect(() => readSample(sample)).toThrow('sim ou não');
      expect(() => readSample(fill(sample, 'talvez'))).toThrow('sim ou não');
      expect(() =>
        readSample(fill(sample).replace('Correta (sim/não): sim', '')),
      ).toThrow('sim ou não');
    });
  });
});
