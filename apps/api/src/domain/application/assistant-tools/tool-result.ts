import type { ConsultedData } from './assistant-answer';
import type { CategoryRecord, ToolResult } from './assistant-tool';

/** O resultado como o modelo o lê: em inglês, um objeto por registro. */
export function toModelJson({
  tool,
  category,
  yearsWithRecords,
  records,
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
    records: records.map(({ year, semester, semesters, values }) => ({
      year,
      ...(semester ? { semester } : { semestersWithRecords: semesters }),
      ...Object.fromEntries(values.map(({ name, value }) => [name, value])),
    })),
  });
}

/** O mesmo resultado como a tela o mostra. */
export function toConsultedData({
  tool,
  label,
  records,
}: ToolResult): ConsultedData[] {
  return records.map((record) => ({
    label,
    period: periodLabel(record),
    values: record.values.map((field) => ({
      id: `${tool}:${periodId(record)}:${field.name}`,
      label: field.label,
      value: formatValue(field.value),
    })),
  }));
}

function periodId({ year, semester }: CategoryRecord) {
  return semester ? `${year}-${semester}` : String(year);
}

function periodLabel({ year, semester }: CategoryRecord) {
  return semester
    ? `${year}, ${semester === 'first' ? '1º' : '2º'} semestre`
    : String(year);
}

function formatValue(value: number | boolean) {
  if (typeof value === 'boolean') {
    return value ? 'Sim' : 'Não';
  }

  return value.toLocaleString('pt-BR');
}
