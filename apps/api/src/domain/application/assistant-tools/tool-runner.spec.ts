import { makeCourseQuestionAnswerer } from 'test/course-assistant/make-course-question-answerer';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { AssistantTool, type ToolResult } from './assistant-tool';
import { AssistantToolCatalog } from './assistant-tool-catalog';
import type { PlannedCall } from './tool-planner';
import { toModelJson } from './tool-result';
import { ToolRunner } from './tool-runner';

let assistant: ReturnType<typeof makeCourseQuestionAnswerer>;

const run = (question: string, ...filters: Omit<PlannedCall, 'tool'>[]) =>
  new ToolRunner(assistant.catalog).run(
    filters.map((filter) => ({ tool: 'get_completion_work', ...filter })),
    { question, courseId: assistant.courseId, currentYear: 2026 },
  );

const yearsOf = ([{ records }]: ToolResult[]) =>
  records.map(({ year }) => year);

const defensesOf = ([result]: ToolResult[]) =>
  result.records.map(({ year, semester, values }) => [
    year,
    semester,
    values.find(({ name }) => name === 'tccDefenses_defesas')?.value,
  ]);

describe('Tool runner', () => {
  beforeEach(() => {
    assistant = makeCourseQuestionAnswerer();
    assistant.repositories.works.courseCompletionWorkData.push(
      ...(
        [
          [2022, 'first', 14],
          [2022, 'second', 7],
          [2023, 'first', 6],
          [2023, 'second', 8],
          [2024, 'first', 16],
        ] as const
      ).map(([year, semester, defenses]) =>
        makeCourseCompletionWorkData({
          year,
          semester,
          defenses,
          enrollments: 35,
          abandonments: 9,
        }),
      ),
    );
  });

  it.each([
    ['only from', 'Defesas desde 2023?', { yearFrom: 2023 }, [2024, 2023]],
    ['only to', 'Defesas até 2023?', { yearTo: 2023 }, [2023, 2022]],
    [
      'a range',
      'Defesas de 2022 a 2023?',
      { yearFrom: 2022, yearTo: 2023 },
      [2023, 2022],
    ],
    [
      'an inverted range',
      'Defesas de 2023 a 2022?',
      { yearFrom: 2023, yearTo: 2022 },
      [2023, 2022],
    ],
  ])('ATOL-04 filters by %s', async (_, question, filters, years) => {
    expect(yearsOf(await run(question, filters))).toEqual(years);
  });

  it.each([
    ['Quantas defesas entre 2022 e 2024?', 1],
    ['As defesas caíram desde 2022?', 1],
    ['Quantas defesas houve ao todo?', 1],
    ['Quantas defesas nos últimos três anos?', 1],
    ['Quantas defesas em 2024?', 0],
    ['Muita gente defende o TCC?', 0],
  ])('ATOL-02 gives the years together only for several years: "%s"', async (question, periods) => {
    const [{ periodValues }] = await run(question, {});

    expect(periodValues).toHaveLength(periods);
  });

  it('ATOL-04 filters by the semester of the question', async () => {
    const results = await run('Defesas no segundo semestre de 2023?', {
      yearFrom: 2023,
      yearTo: 2023,
      semester: 'second',
    });

    expect(defensesOf(results)).toEqual([[2023, 'second', 8]]);
  });

  it('ATOL-04 ignores a year and a semester the question does not name', async () => {
    const results = await run('Muita gente desiste do TCC?', {
      yearFrom: 2024,
      yearTo: 2024,
      semester: 'first',
    });

    expect(defensesOf(results)).toEqual([
      [2024, undefined, 16],
      [2023, undefined, 14],
      [2022, undefined, 21],
    ]);
  });

  it('ATOL-04 covers both years when the model calls the same tool twice', async () => {
    const results = await run(
      'Compare 2022 e 2023',
      { yearFrom: 2022, yearTo: 2022 },
      { yearFrom: 2023, yearTo: 2023 },
    );

    expect(results).toHaveLength(1);
    expect(yearsOf(results)).toEqual([2023, 2022]);
  });

  it.each(['Defesas no segundo semestre de 2023?', 'Defesas em 2023/2?'])(
    'ATOL-05 separates the semesters when the question cites one, even without a filter: %s',
    async (question) => {
      const results = await run(question, { yearFrom: 2023, yearTo: 2023 });

      expect(defensesOf(results)).toEqual([
        [2023, 'second', 8],
        [2023, 'first', 6],
      ]);
    },
  );

  it('ATOL-05 gives one record per year with its semesters otherwise', async () => {
    const [{ records }] = await run('Quantas defesas?', {});

    expect(records.map(({ year, semesters }) => [year, semesters])).toEqual([
      [2024, ['first']],
      [2023, ['first', 'second']],
      [2022, ['first', 'second']],
    ]);
  });

  it('ATOL-06 says there are no records and returns the years that exist', async () => {
    const results = await run('Defesas em 2019?', {
      yearFrom: 2019,
      yearTo: 2019,
    });

    expect(yearsOf(results)).toEqual([2024, 2023, 2022]);
    expect(toModelJson(results[0])).toContain(
      'There are no records for the requested period',
    );
    expect(toModelJson(results[0])).not.toContain('2019');
    expect(results[0].limitations).toEqual([
      'Não há registros de "Trabalho de conclusão de curso" no período pedido. Os dados mostrados são dos anos que existem.',
    ]);
  });

  it('ATOL-06 drops the oldest years of the largest result to fit the model', async () => {
    const big = (name: string, years: number[]) =>
      new (class extends AssistantTool {
        name = name;
        description = '';
        run = (): Promise<ToolResult> =>
          Promise.resolve({
            tool: name,
            category: name,
            label: name,
            yearsWithRecords: [...years].reverse(),
            records: years.map((year) => ({
              year,
              semesters: ['first'],
              values: Array.from({ length: 150 }, (_, index) => ({
                name: `field_number_${index}`,
                label: '',
                value: 1000,
              })),
            })),
            periodValues: [],
            isFallback: false,
            omittedYears: [],
            limitations: [],
          });
      })();

    const [large, small] = await new ToolRunner(
      new AssistantToolCatalog([
        big('large', [2024, 2023, 2022, 2021]),
        big('small', [2024]),
      ]),
    ).run([{ tool: 'large' }, { tool: 'small' }], {
      question: 'Tudo?',
      courseId: 'course-1',
      currentYear: 2026,
    });

    expect(toModelJson(large).length + toModelJson(small).length).toBeLessThan(
      12_000,
    );
    expect(large.records[0].year).toBe(2024);
    expect(small.records).toHaveLength(1);
    expect(large.omittedYears).toEqual([2021, 2022]);
    expect(toModelJson(large)).toContain('"omittedYears":[2021,2022]');
    expect(large.limitations).toEqual([
      'Os dados de "large" de 2021 e 2022 não foram usados na resposta.',
    ]);
  });
});
