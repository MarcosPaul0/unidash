import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { ToolRunner } from '@/domain/application/assistant-tools/tool-runner';
import { makeCourseQuestionAnswerer } from '../make-course-question-answerer';
import dataset from './dataset.json';
import { assertApproved, type EvaluationQuestion, parseDataset } from './dataset';

const { catalog } = makeCourseQuestionAnswerer();

/** O dataset de verdade, com uma pergunta trocada. */
const changing = (id: string, change: Partial<Record<keyof EvaluationQuestion, unknown>>) =>
  dataset.map((question) =>
    question.id === id ? { ...question, ...change } : question,
  );
const call = (tool: string, args: object) => ({ tool, arguments: [args] });

describe('Evaluation dataset', () => {
  it('EVAL-01 has 80 questions, each with a category, an answer and accepted plans', () => {
    const questions = parseDataset(dataset, catalog);

    expect(questions).toHaveLength(80);
    expect(new Set(questions.map(({ id }) => id)).size).toBe(80);
    expect(new Set(questions.map(({ question }) => question)).size).toBe(80);
    questions.forEach(({ category, expected, plans, accepted, refusal }) => {
      expect(category).not.toBe('');
      expect(expected).not.toBe('');
      expect(plans.length).toBeGreaterThan(0);
      expect(accepted.length > 0).toBe(refusal !== 'expected');
    });
  });

  it('EVAL-01 keeps the 34 reference and the 34 control questions, and adds 12', () => {
    const count = (origin: string) =>
      dataset.filter((question) => question.origin === origin).length;

    expect(['reference', 'control', 'new'].map(count)).toEqual([34, 34, 12]);
  });

  it('EVAL-01 expects no tool exactly in the questions without data', () => {
    dataset.forEach(({ id, refusal, plans }) => {
      expect([id, plans.some((plan) => plan.length === 0)]).toEqual([
        id,
        refusal === 'expected',
      ]);
    });
  });

  it('EVAL-01 says which questions cite a semester as the system reads them', async () => {
    const groups: string[] = [];
    const runner = new ToolRunner(
      new AssistantToolCatalog([
        {
          name: 'any',
          label: '',
          description: '',
          run: async ({ groupBy }) => {
            groups.push(groupBy);

            return {
              ...{ tool: 'any', category: '', label: '', limitations: [] },
              ...{ yearsWithRecords: [], records: [], periodValues: [] },
              ...{ isFallback: false, omittedYears: [] },
            };
          },
        },
      ]),
    );

    for (const { question } of dataset) {
      await runner.run([{ tool: 'any' }], {
        question,
        courseId: 'curso',
        currentYear: 2026,
      });
    }

    expect(dataset.map(({ citesSemester }) => citesSemester)).toEqual(
      groups.map((groupBy) => groupBy === 'semester'),
    );
  });

  it.each([
    ['no expected answer', { expected: ' ' }],
    ['no accepted plan', { plans: [] }],
    ['no accepted value', { accepted: [] }],
    ['a tool that does not exist', { plans: [[call('get_weather', {})]] }],
    [
      'an indicator that does not exist',
      { plans: [[call('get_inep_criterion', { indicator: '9.9' })]] },
    ],
    [
      'a filter that the tool does not have',
      { plans: [[call('get_departures', { year: 2024 })]] },
    ],
    [
      'a call without accepted arguments',
      { plans: [[{ tool: 'get_departures', arguments: [] }]] },
    ],
    ['the text of another question', { question: dataset[0].question }],
    ['an unknown category', { category: 'outra' }],
  ])('EVAL-02 names the question with %s', (_, change) => {
    expect(() => parseDataset(changing('Q08', change), catalog)).toThrow('Q08');
  });

  it('EVAL-02 refuses a dataset without the 80 questions', () => {
    expect(() => parseDataset(dataset.slice(1), catalog)).toThrow('80');
  });

  const approval = { datasetHash: 'abc', date: '2026-12-24', words: 'ok' };

  it('EVAL-21 refuses the full evaluation without the approval of the user', () => {
    expect(() => assertApproved(null, 'abc')).toThrow('aprovado');
  });

  it('EVAL-21 refuses the approval of another version of the dataset', () => {
    expect(() => assertApproved(approval, 'outro')).toThrow('aprovado');
  });

  it('EVAL-21 accepts the approval of this version', () => {
    expect(() => assertApproved(approval, 'abc')).not.toThrow();
  });
});
