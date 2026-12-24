import type { FieldValue } from '../assistant-tool';

/** Nome para o modelo e rótulo para a tela. */
export type FieldNames<Key extends string> = Record<Key, [string, string]>;

export function sumOf<T>(records: T[], pick: (record: T) => number) {
  return records.reduce((sum, record) => sum + pick(record), 0);
}

/** Uma casa decimal. */
export function ratio(numerator: number, denominator: number) {
  return Math.round((numerator / denominator) * 10) / 10;
}

/** Um campo por chave, somado nos registros do grupo. */
export function sumFields<Key extends string>(
  records: Record<NoInfer<Key>, number>[],
  names: FieldNames<Key>,
  group?: string,
): FieldValue[] {
  return entriesOf(names).map(([key, [name, label]]) => ({
    name,
    group,
    label,
    value: sumOf(records, (record) => record[key]),
  }));
}

/** Um campo por opção, com quantas vezes ela aparece. */
export function countFields<Key extends string>(
  options: NoInfer<Key>[],
  names: FieldNames<Key>,
  group: string,
  groupLabel: string,
): FieldValue[] {
  return entriesOf(names).map(([key, [name, label]]) => ({
    name,
    group,
    label: `${groupLabel}: ${label}`,
    value: options.filter((option) => option === key).length,
  }));
}

function entriesOf<Key extends string>(names: FieldNames<Key>) {
  return Object.entries(names) as [Key, [string, string]][];
}
