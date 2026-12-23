import { calculate, describeCalculation, isPercentage, type Calculation } from './calculate';
import type { ConsultedData } from './assistant-answer';
import type {
  CategoryRecord,
  FieldValue,
  ToolResult,
} from './assistant-tool';

/** O resultado como o modelo o lê: em inglês, um objeto por registro. */
export function toModelJson({
  tool,
  category,
  yearsWithRecords,
  records,
  periodValues,
  isFallback,
  omittedYears,
  criterion,
}: ToolResult) {
  if (criterion) {
    return JSON.stringify({
      tool,
      category,
      indicator: criterion.indicator,
      subject: criterion.subject,
      criterion: criterion.text,
      // Pela ordem em que a resposta deve tratar deles.
      firstGiveTheNumbersOf: criterion.requirements.flatMap(
        ({ supportedBy = [] }) => supportedBy,
      ),
      thenSayThereIsNoDataAbout: criterion.requirements
        .filter(({ supportedBy }) => !supportedBy)
        .map(({ textInEnglish }) => textInEnglish),
    });
  }

  return JSON.stringify({
    tool,
    category,
    yearsWithRecords,
    ...(records.length === 0 && {
      note: 'There are no records at all. Missing data is not zero.',
    }),
    ...(isFallback && {
      note: 'There are no records for the requested period, which is not the same as zero. These are all the existing records.',
    }),
    ...(omittedYears.length > 0 && { omittedYears }),
    records: records.map(({ year, semester, semesters, values, missingData, snapshot }) => ({
      year,
      ...(snapshot && { snapshot }),
      ...(semester ? { semester } : { semestersWithRecords: semesters }),
      ...toModelFields(values),
      ...(missingData?.length && { missingData }),
    })),
    ...(periodValues.length > 0 && {
      periodValues: periodValues.map(({ period, values, notes }) => ({
        period,
        ...toModelFields(values),
        ...(notes?.length && { notes }),
      })),
    }),
  });
}

function toModelFields(values: FieldValue[]) {
  const fields: Record<string, unknown> = {};

  values.forEach(({ name, group, value }) => {
    if (!group) {
      fields[name] = value;
      return;
    }

    fields[group] = { ...(fields[group] as object), [name]: value };
  });

  return fields;
}

/** O mesmo resultado como a tela o mostra. */
export function toConsultedData(result: ToolResult): ConsultedData[] {
  return periodsOf(result).map(({ id, label, values }) => ({
    label: result.label,
    period: label,
    values: values.map((field) => ({
      id: valueId(result.tool, id, field),
      label: field.label,
      value: formatValue(field),
    })),
  }));
}

/** Cada campo com o id que a tela usa. */
export function valuesWithIds(result: ToolResult) {
  return periodsOf(result).flatMap(({ id, values }) =>
    values.map((field) => ({ id: valueId(result.tool, id, field), field })),
  );
}

function periodsOf({ records, periodValues }: ToolResult) {
  return [
    ...records.map((record) => ({
      id: periodId(record),
      label: periodLabel(record),
      values: record.values,
    })),
    ...periodValues.map(({ period, periodLabel, values }) => ({
      id: period,
      label: periodLabel,
      values,
    })),
  ];
}

/** As contas que comprovam o texto, como mais uma categoria. */
export function toConsultedCalculations(
  calculations: Calculation[],
): ConsultedData[] {
  return calculations.length > 0
    ? [
        {
          label: 'Cálculos',
          period: 'Com os dados consultados',
          values: calculations.map((calculation, index) => ({
            id: `calculate:${index + 1}`,
            label: describeCalculation(calculation),
            value: formatNumber(
              Math.round(calculate(calculation)! * 100) / 100,
              isPercentage(calculation) ? '%' : undefined,
            ),
          })),
        },
      ]
    : [];
}

function valueId(
  tool: string,
  period: string,
  { id, group, name }: FieldValue,
) {
  return id ?? [tool, period, group, name].filter(Boolean).join(':');
}

function periodId({ year, semester }: CategoryRecord) {
  return semester ? `${year}-${semester}` : String(year);
}

function periodLabel({ year, semester }: CategoryRecord) {
  return semester
    ? `${year}, ${semester === 'first' ? '1º' : '2º'} semestre`
    : String(year);
}

function formatValue({ value, unit }: FieldValue) {
  if (typeof value === 'boolean') {
    return value ? 'Sim' : 'Não';
  }

  return formatNumber(value, unit);
}

function formatNumber(value: number, unit?: FieldValue['unit']) {
  const number = value.toLocaleString('pt-BR');

  return unit === '%' ? `${number}%` : [number, unit].filter(Boolean).join(' ');
}
