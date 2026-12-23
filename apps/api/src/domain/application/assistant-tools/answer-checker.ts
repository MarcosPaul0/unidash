import type { FieldValue, ToolResult } from './assistant-tool';
import { calculate, type Calculation } from './calculate';
import { numbersIn, type WrittenNumber } from './numbers-in-text';

const MAX_DECIMALS = 2;

/** Tudo o que pode apoiar um número do texto. */
export interface Evidence {
  results: ToolResult[];
  /** Anos citados na pergunta, de 1900 ao corrente. */
  askedYears: number[];
  calculations: Calculation[];
}

export interface AnswerCheck {
  isEmpty: boolean;
  /** Números que não estão nos dados: uma conta ainda pode comprová-los. */
  unknownNumbers: string[];
  /** Quantidade que nem dá para conferir, como "metade". */
  unverifiableQuantity: boolean;
}

export function checkAnswer(text: string, evidence: Evidence): AnswerCheck {
  const numbers = numbersIn(withoutReferences(text, evidence.results));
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
  };
}

/** As contas que usam só valores dos resultados. */
export function supportedCalculations(
  calculations: Calculation[],
  results: ToolResult[],
) {
  const available = new Set(fieldsOf(results).map(({ value }) => value));

  return calculations.filter(
    (calculation) =>
      calculation.values.every((value) => available.has(value)) &&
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
    // "Docentes com 9 ou mais produções", "2024 a 2026".
    ...results
      .flatMap(({ periodValues }) => periodValues)
      .flatMap(({ periodLabel, notes = [], values }) => [
        periodLabel,
        ...notes,
        ...values.map(({ label }) => label.replace(/\d\.\d+/g, '')),
      ])
      .flatMap((text) => numbersIn(text).map(({ value }) => value)),
  ]);
}

/** Apaga os números que são referência, não quantidade. */
function withoutReferences(text: string, results: ToolResult[]) {
  const records = results.flatMap((result) => result.records);
  const semesters = records.flatMap((record) => record.semesters);
  const hasFullYear = records.some((record) => record.semesters.length > 1);
  const hasConcept = results.some(({ concept }) => concept);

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
    ...(hasConcept
      ? ['(?<=(?:indicador|critério)\\s(?:do INEP\\s)?)2\\.16(?![\\d.,]\\d)']
      : []),
  ];

  return references.length > 0
    ? text.replace(new RegExp(references.join('|'), 'giu'), '')
    : text;
}
