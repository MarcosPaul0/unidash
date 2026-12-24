import {
  checkAnswer,
  nameMissingYear,
  supportedCalculations,
} from './answer-checker';
import type { ToolResult } from './assistant-tool';
import type { Calculation } from './calculate';

const RESULT: ToolResult = {
  tool: 'get_active_students',
  category: 'active_students (alunos ativos)',
  label: 'Alunos ativos',
  yearsWithRecords: [2023, 2025],
  records: [
    {
      year: 2025,
      semesters: ['first', 'second'],
      values: [
        { name: 'total', label: 'Alunos ativos', value: 1234 },
        { name: 'ratio', label: 'Alunos por docente', value: 11.2 },
        { name: 'few', label: 'Poucos', value: 6 },
        { name: 'old', subjectYear: 2019, label: 'Ingresso', value: 100 },
        { name: 'hasPlan', label: 'Plano', value: true },
      ],
    },
  ],
  periodValues: [],
  isFallback: false,
  omittedYears: [],
  limitations: [],
};

const check = (
  text: string,
  {
    results = [RESULT],
    askedYears = [] as number[],
    calculations = [] as Calculation[],
  } = {},
) => checkAnswer(text, {
    results,
    askedYears,
    calculations,
    isAboutCriterion: false,
  });

describe('Answer checker', () => {
  it.each([
    'há 1234 alunos ativos em 2025',
    'há 1.234 alunos ativos',
    'há 11,2 alunos por docente',
    'há 11.2 alunos por docente',
    'há 6,0 poucos',
    'há seis poucos',
    'de 2019 restam 100 (100%)',
    'há registros em 2023,2025',
    'nos dois semestres de 2025, 6',
    'no 1º semestre de 2025 e em 2025/2, 6',
  ])('ATOL-11 finds in the results the numbers of "%s"', (text) => {
    expect(check(text)).toEqual({
      isEmpty: false,
      unknownNumbers: [],
      unverifiableQuantity: false,
      claimsVerdict: false,
    });
  });

  it.each([
    ['há 1235 alunos', ['1235']],
    ['há 11,3 alunos por docente', ['11,3']],
    ['há 7 em 2024', ['7', '2024']],
    ['há sete', ['sete']],
    ['há 2 semestral', ['2']],
    ['há 1.2.3 alunos', []],
  ])('ATOL-11 does not find the numbers of "%s"', (text, unknownNumbers) => {
    const result = check(text);

    expect(result.unknownNumbers).toEqual(unknownNumbers);
    expect(
      result.unknownNumbers.length > 0 || result.unverifiableQuantity,
    ).toBe(true);
  });

  it('ATOL-11 does not take a semester without records as known', () => {
    const [record] = RESULT.records;
    const results: ToolResult[] = [
      { ...RESULT, records: [{ ...record, semesters: ['first'] }] },
    ];

    expect(check('no 2º semestre, 6', { results }).unknownNumbers).toEqual([
      '2',
    ]);
    expect(check('nos dois semestres, 6', { results }).unknownNumbers).toEqual([
      'dois',
    ]);
  });

  it('ATOL-11 accepts from the question only its years', () => {
    expect(check('em 2021 não há', { askedYears: [2021] })).toMatchObject({
      unknownNumbers: [],
    });
  });

  it.each([
    'há 10 mil alunos',
    'há vinte e seis alunos',
    'metade dos alunos',
    'zero alunos',
    'cem alunos',
    'dois mil alunos',
    'o dobro',
  ])('ATOL-12 cannot verify the quantity of "%s"', (text) => {
    expect(check(text).unverifiableQuantity).toBe(true);
  });

  it('ATOL-12 knows an empty text', () => {
    expect(check(' ').isEmpty).toBe(true);
  });

  it.each([
    [{ operation: 'sum', values: [1234, 6] }, 'são 1240'],
    [{ operation: 'average', values: [100, 6] }, 'são 53'],
    [{ operation: 'difference', values: [6, 100] }, 'são 94 a menos'],
    [{ operation: 'ratio', values: [100, 6] }, 'são 16,67'],
    [{ operation: 'ratio', values: [100, 6] }, 'são 17'],
    [{ operation: 'percentage', values: [100, 1234] }, 'são 8,1%'],
    [{ operation: 'percentage_change', values: [100, 6] }, 'caiu 94%'],
  ] as [Calculation, string][])(
    'ATOL-11 proves with %j that "%s"',
    (calculation, text) => {
      const calculations = supportedCalculations([calculation], [RESULT]);

      expect(calculations).toEqual([calculation]);
      expect(check(text).unknownNumbers).toHaveLength(1);
      expect(check(text, { calculations }).unknownNumbers).toEqual([]);
    },
  );

  it.each([
    ['another result', { operation: 'sum', values: [100, 6] }, 'são 107'],
    ['a wrong rounding', { operation: 'ratio', values: [100, 6] }, 'são 16,6'],
    [
      'more than two decimals',
      { operation: 'ratio', values: [100, 6] },
      'são 16,667',
    ],
  ] as [string, Calculation, string][])(
    'ATOL-11 does not accept %s',
    (_, calculation, text) => {
      expect(
        check(text, { calculations: [calculation] }).unknownNumbers,
      ).toHaveLength(1);
    },
  );

  it.each([
    ['a value out of the results', { operation: 'sum', values: [6, 7] }],
    ['a year', { operation: 'difference', values: [2025, 2023] }],
    ['a missing value', { operation: 'ratio', values: [6] }],
    ['no value', { operation: 'sum', values: [] }],
    [
      'a part larger than the whole',
      { operation: 'percentage', values: [100, 6] },
    ],
  ] as [string, Calculation][])(
    'ATOL-11 ignores a calculation with %s',
    (_, calculation) => {
      expect(supportedCalculations([calculation], [RESULT])).toEqual([]);
    },
  );

  it.each(['sum', 'average'] as const)(
    'ATOL-11 does not accept the %s of values that are already averages',
    (operation) => {
      const [record] = RESULT.records;
      const values = [
        { name: 'a', label: 'A', value: 135, isNotAdditive: true },
        { name: 'b', label: 'B', value: 137, isNotAdditive: true },
      ];
      const results = [{ ...RESULT, records: [{ ...record, values }] }];

      expect(
        supportedCalculations([{ operation, values: [135, 137] }], results),
      ).toEqual([]);
      expect(
        supportedCalculations(
          [{ operation: 'difference', values: [137, 135] }],
          results,
        ),
      ).toHaveLength(1);
    },
  );

  it('ATOL-11 ignores a division by zero', () => {
    const [record] = RESULT.records;
    const zero = { name: 'zero', label: 'Zero', value: 0 };
    const results = [
      {
        ...RESULT,
        records: [{ ...record, values: [...record.values, zero] }],
      },
    ];

    expect(
      supportedCalculations(
        [{ operation: 'ratio', values: [6, 0] }],
        results,
      ),
    ).toEqual([]);
  });

  it('ATOL-11 tells the code of an indicator from a quantity', () => {
    const criterion = {
      indicator: '1.7',
      subject: 'internship',
      text: 'At least 5 teachers.',
      relatedTools: [],
      requirements: [],
    };
    const results = [RESULT, { ...RESULT, records: [], criterion }];

    expect(
      check('no indicador 1.7, com 5 docentes, 6', { results }).unknownNumbers,
    ).toEqual([]);
    expect(check('há 1.7 estágios', { results }).unknownNumbers).toEqual([
      '1.7',
    ]);
    expect(check('o indicador 1.7').unknownNumbers).toEqual(['1.7']);
  });

  describe('a text without a year', () => {
    const [record] = RESULT.records;
    const older = {
      ...record,
      year: 2023,
      values: [{ name: 'few', label: 'Poucos', value: 6 }],
    };
    const results = [{ ...RESULT, records: [record, older] }];

    it.each([
      ['há 1.234 alunos.', 'há 1.234 alunos. Os dados são de 2025.'],
      ['há 6 e 1234 alunos', 'há 6 e 1234 alunos. Os dados são de 2025.'],
    ])('ATOL-17 names the only year that has the numbers of "%s"', (text, named) => {
      expect(nameMissingYear(text, results)).toBe(named);
    });

    it.each([
      ['two years have the number', 'há 6 alunos.'],
      ['the text names a year', 'em 2025 há 1234 alunos.'],
      ['the text has no number', 'não há como concluir.'],
      ['no year has every number', 'há 1234 e 99 alunos.'],
    ])('ATOL-17 adds nothing when %s', (_, text) => {
      expect(nameMissingYear(text, results)).toBe(text);
    });
  });
});
