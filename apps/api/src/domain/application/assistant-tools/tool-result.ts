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
}: ToolResult) {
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
export function toConsultedData({
  tool,
  label,
  records,
  periodValues,
}: ToolResult): ConsultedData[] {
  return [
    ...records.map((record) => ({
      label,
      period: periodLabel(record),
      values: record.values.map((field) =>
        toConsultedValue(field, valueId(tool, periodId(record), field)),
      ),
    })),
    ...periodValues.map(({ period, periodLabel, values }) => ({
      label,
      period: periodLabel,
      values: values.map((field) =>
        toConsultedValue(field, valueId(tool, period, field)),
      ),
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

function toConsultedValue(field: FieldValue, id: string) {
  return { id, label: field.label, value: formatValue(field) };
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
