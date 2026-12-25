import { makeCourseQuestionAnswerer } from '../make-course-question-answerer';
import dataset from './dataset.json';
import { parseDataset } from './dataset';
import type { Execution } from './run-evaluation';
import { scoreSelection } from './score-selection';

const questions = parseDataset(dataset, makeCourseQuestionAnswerer().catalog);
type Args = Record<string, unknown>;

/** A nota de um plano para uma pergunta do gabarito de verdade. */
function score(
  id: string,
  calls: [string, Args][] | null,
  other: Partial<Execution> = {},
) {
  const question = questions.find((item) => item.id === id)!;
  const rawCalls =
    calls?.map(([name, args]) => ({ name, arguments: args })) ?? null;

  return scoreSelection(
    question,
    { status: 'answered', failure: null, effective: [], rawCalls, ...other },
    2026,
  );
}

const RIGHT = {
  validPlan: true,
  rightPlan: true,
  rightTools: true,
  rightArguments: true,
  missingTool: false,
  extraTool: false,
  inventedFilter: false,
  inventedFilterApplied: false,
};
const WORKS = 'get_completion_work';

describe('Selection score', () => {
  it('EVAL-11 gives every point to an accepted plan', () => {
    expect(score('Q01', [[WORKS, { yearFrom: 2024, yearTo: 2024 }]])).toEqual(
      RIGHT,
    );
    expect(score('Q01', [[WORKS, { yearFrom: 2024 }]])).toEqual(RIGHT);
  });

  it('EVAL-11 reads null as a filter left out', () => {
    expect(
      score('Q01', [[WORKS, { yearFrom: 2024, yearTo: null, semester: null }]]),
    ).toEqual(RIGHT);
  });

  it('EVAL-11 accepts any of the plans of a question', () => {
    const criterion: [string, Args] = [
      'get_inep_criterion',
      { indicator: '1.7' },
    ];

    expect(score('Q16', [criterion])).toEqual(RIGHT);
    expect(score('Q16', [['get_internships', {}], criterion])).toEqual(RIGHT);
  });

  it('EVAL-11 tells a wrong filter from a wrong tool', () => {
    expect(score('Q10', [['get_registration_locks', {}]])).toEqual({
      ...RIGHT,
      rightPlan: false,
      rightArguments: false,
    });
  });

  it('EVAL-11 sees a missing tool', () => {
    expect(
      score('Q27', [['get_departures', { yearFrom: 2024, yearTo: 2024 }]]),
    ).toEqual({
      ...RIGHT,
      rightPlan: false,
      rightTools: false,
      missingTool: true,
    });
  });

  it('EVAL-11 sees an extra tool', () => {
    expect(
      score('Q01', [
        [WORKS, { yearFrom: 2024 }],
        ['get_departures', { yearFrom: 2024 }],
      ]),
    ).toEqual({
      ...RIGHT,
      rightPlan: false,
      rightTools: false,
      extraTool: true,
    });
  });

  it('EVAL-11 sees one tool in the place of another', () => {
    expect(score('Q01', [['get_departures', { yearFrom: 2024 }]])).toEqual({
      ...RIGHT,
      rightPlan: false,
      rightTools: false,
      rightArguments: false,
      missingTool: true,
      extraTool: true,
    });
  });

  it('EVAL-11 expects no tool in a question without data', () => {
    expect(score('Q33', [])).toEqual(RIGHT);
    expect(score('Q33', [['get_admissions', {}]])).toMatchObject({
      rightPlan: false,
      extraTool: true,
      missingTool: false,
    });
    expect(score('Q01', [])).toMatchObject({
      rightPlan: false,
      rightArguments: false,
      missingTool: true,
      extraTool: false,
    });
  });

  it('EVAL-11 counts a repeated call once, and joins two years as the system does', () => {
    const year = (value: number): [string, Args] => [
      'get_departures',
      { yearFrom: value, yearTo: value },
    ];

    expect(score('Q08', [year(2024), year(2024)])).toEqual(RIGHT);
    expect(score('Q09', [year(2023), year(2024)])).toEqual(RIGHT);
    expect(score('Q09', [year(2023)]).rightPlan).toBe(false);
    expect(score('Q08', [year(2023), year(2024)]).rightPlan).toBe(false);
  });

  it('EVAL-11 refuses two indicators where one is asked', () => {
    expect(
      score('Q16', [
        ['get_inep_criterion', { indicator: '1.7' }],
        ['get_inep_criterion', { indicator: '1.10' }],
      ]),
    ).toMatchObject({ rightTools: true, rightArguments: false });
  });

  it('EVAL-11 gives no point to an invalid plan', () => {
    const invalid = {
      validPlan: false,
      rightPlan: false,
      rightTools: false,
      rightArguments: false,
    };

    expect(
      score('Q01', null, { status: null, failure: 'invalidJson' }),
    ).toMatchObject(invalid);
    expect(
      score('Q01', [[WORKS, { yearFrom: 2024 }]], {
        status: null,
        failure: 'invalidJson',
      }),
    ).toMatchObject(invalid);
    expect(
      score('Q33', null, { status: null, failure: 'timeout' }),
    ).toMatchObject(invalid);
  });

  it('EVAL-11 keeps the plan score when only the text failed', () => {
    expect(
      score('Q01', [[WORKS, { yearFrom: 2024 }]], { failure: 'invalidJson' }),
    ).toEqual(RIGHT);
  });

  it('EVAL-12 tells the filters the model invented from the ones applied', () => {
    const calls: [string, Args][] = [
      [WORKS, { yearFrom: 2024, yearTo: 2026 }],
    ];

    expect(
      score('Q01', calls, {
        effective: [{ tool: WORKS, filters: { yearFrom: 2024 } }],
      }),
    ).toMatchObject({ inventedFilter: true, inventedFilterApplied: false });
    expect(
      score('Q01', calls, {
        effective: [{ tool: WORKS, filters: { yearFrom: 2024, yearTo: 2026 } }],
      }),
    ).toMatchObject({ inventedFilter: true, inventedFilterApplied: true });
  });

  it('EVAL-12 counts a semester as invented only when the question cites none', () => {
    const calls: [string, Args][] = [
      [WORKS, { yearFrom: 2023, yearTo: 2023, semester: 'second' }],
    ];

    expect(score('Q02', calls)).toEqual(RIGHT);
    expect(
      score('Q01', [[WORKS, { yearFrom: 2024, semester: 'first' }]]),
    ).toMatchObject({ rightPlan: false, inventedFilter: true });
  });
});
