import type { ConsultedData } from './assistant-answer';
import type { ToolResult } from './assistant-tool';

/** O resultado como o modelo o lê: em inglês, um objeto por registro. */
export function toModelJson({
  tool,
  category,
  yearsWithRecords,
  records,
}: ToolResult) {
  return JSON.stringify({
    tool,
    category,
    yearsWithRecords,
    records: records.map(({ year, semesters, values }) => ({
      year,
      semestersWithRecords: semesters,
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
  return records.map(({ year, values }) => ({
    label,
    period: String(year),
    values: values.map((field) => ({
      id: `${tool}:${year}:${field.name}`,
      label: field.label,
      value: formatValue(field.value),
    })),
  }));
}

function formatValue(value: number | boolean) {
  if (typeof value === 'boolean') {
    return value ? 'Sim' : 'Não';
  }

  return value.toLocaleString('pt-BR');
}
