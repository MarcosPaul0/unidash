import type { FieldValue, ToolResult } from './assistant-tool';
import { calculate, type Calculation } from './calculate';
import { citesWrongConcept, claimsCriterion } from './criterion-claims';
import { numbersIn, type WrittenNumber } from './numbers-in-text';

const MAX_DECIMALS = 2;

/** Tudo o que pode apoiar um número do texto. */
export interface Evidence {
  results: ToolResult[];
  /** Anos citados na pergunta, de 1900 ao corrente. */
  askedYears: number[];
  calculations: Calculation[];
  /** A pergunta ou os dados tratam de um critério do INEP. */
  isAboutCriterion: boolean;
}

export interface AnswerCheck {
  isEmpty: boolean;
  /** Números que não estão nos dados: uma conta ainda pode comprová-los. */
  unknownNumbers: string[];
  /** Quantidade que nem dá para conferir, como "metade". */
  unverifiableQuantity: boolean;
  /** Diz que um critério é ou não atendido, ou cita outro conceito. */
  claimsVerdict: boolean;
}

export function checkAnswer(text: string, evidence: Evidence): AnswerCheck {
  const content = withoutReferences(text, evidence.results);
  const concept = evidence.results.find((result) => result.concept)?.concept;
  const numbers = numbersIn(content);
  const known = knownNumbers(evidence);
  const calculated = evidence.calculations.flatMap(
    (calculation) => calculate(calculation) ?? [],
  );

  return {
    isEmpty: !text.trim(),
    unknownNumbers: numbers
      .filter(
        (number) =>
          number.value !== null &&
          !known.has(number.value) &&
          !calculated.some((result) => isResult(number, result)),
      )
      .map((number) => number.text),
    unverifiableQuantity: numbers.some(({ value }) => value === null),
    claimsVerdict:
      citesWrongConcept(content, concept) ||
      (evidence.isAboutCriterion && claimsCriterion(content, concept)),
  };
}

/**
 * Um número sem ano não se confere. Se o texto não cita ano e só um registro
 * tem todos os números dele, o código diz de quando são os dados.
 */
export function nameMissingYear(text: string, results: ToolResult[]) {
  const numbers = numbersIn(text).map(({ value }) => value);

  if (numbers.length === 0 || /(?<!\d)(?:19|20)\d{2}(?!\d)/.test(text)) {
    return text;
  }

  const sources = results
    .flatMap(({ records }) => records)
    .filter(({ values }) =>
      numbers.every((number) => values.some(({ value }) => value === number)),
    );

  return sources.length === 1
    ? `${text.replace(/(?<![.!?])$/, '.')} Os dados são de ${sources[0].year}.`
    : text;
}

/** As contas que usam só valores dos resultados. */
export function supportedCalculations(
  calculations: Calculation[],
  results: ToolResult[],
) {
  const fields = fieldsOf(results);
  const available = new Set(fields.map(({ value }) => value));
  const additive = new Set(
    fields
      .filter(({ isNotAdditive }) => !isNotAdditive)
      .map(({ value }) => value),
  );

  return calculations.filter(
    (calculation) =>
      calculation.values.every((value) =>
        ['sum', 'average'].includes(calculation.operation)
          ? additive.has(value)
          : available.has(value),
      ) &&
      calculate(calculation) !== null,
  );
}

/** O número do texto é o resultado, arredondado para as casas que ele usa. */
export function isResult({ value, decimals }: WrittenNumber, result: number) {
  const scale = 10 ** decimals;

  // Sem sinal: uma queda de -12% é escrita "queda de 12%".
  return (
    decimals <= MAX_DECIMALS &&
    value === Math.round(Math.abs(result) * scale + 1e-9) / scale
  );
}

function fieldsOf(results: ToolResult[]): FieldValue[] {
  return results.flatMap(({ records, periodValues }) =>
    [...records, ...periodValues].flatMap(({ values }) => values),
  );
}

function knownNumbers({ results, askedYears }: Evidence) {
  const fields = fieldsOf(results);

  return new Set([
    ...askedYears,
    ...results.flatMap(({ yearsWithRecords }) => yearsWithRecords),
    ...fields.flatMap(({ value, subjectYear }) => [value, subjectYear]),
    // "Pelo menos 50% dos docentes com 9 produções em 3 anos".
    ...results.flatMap(({ criterion }) =>
      criterion ? numbersIn(criterion.text).map(({ value }) => value) : [],
    ),
    // "Docentes com 9 ou mais produções", "2024 a 2026".
    ...results
      .flatMap(({ periodValues }) => periodValues)
      .flatMap(({ period, notes = [], values }) => [
        period,
        ...notes,
        ...values.map(({ label }) => label),
      ])
      .map((text) => text.replace(/\d\.\d+/g, ''))
      .flatMap((text) => numbersIn(text).map(({ value }) => value)),
  ]);
}

/** Apaga os números que são referência, não quantidade. */
function withoutReferences(text: string, results: ToolResult[]) {
  const records = results.flatMap((result) => result.records);
  const semesters = records.flatMap((record) => record.semesters);
  const hasFullYear = records.some((record) => record.semesters.length > 1);
  const indicators = results
    .flatMap(({ concept, criterion }) => [
      ...(concept ? ['2.16'] : []),
      ...(criterion ? [criterion.indicator] : []),
    ])
    .map((indicator) => indicator.replace('.', '[.,]'))
    .join('|');

  const references = [
    // "1º semestre" e "2024/1", se há registro desse semestre.
    ...(['first', 'second'] as const)
      .map((semester, index) => ({ semester, number: index + 1 }))
      .filter(({ semester }) => semesters.includes(semester))
      .flatMap(({ number }) => [
        `(?<![\\d.,])${number}\\s?[ºo°]\\s*(?=semestre)`,
        `(?<=(?<!\\d)\\d{4})[/.]${number}(?!\\d)`,
      ]),
    ...(hasFullYear ? ['(?<!\\p{L})(?:dois|2)\\s+(?=semestres)'] : []),
    // Só onde o código é referência: "1.7 estágios" é quantidade.
    ...(indicators
      ? [
          `(?<=(?:indicador|critério|item|no|do|ao|o)\\s(?:do INEP\\s)?)(?:${indicators})(?!\\d|[.,]\\d)`,
        ]
      : []),
  ];

  return references.length > 0
    ? text.replace(new RegExp(references.join('|'), 'giu'), '')
    : text;
}
