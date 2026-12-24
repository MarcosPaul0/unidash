import type { TopicFact } from '../assistant-topic';
import { joinList } from '../years';

const PERIOD_IN_YEARS = 3;
const LARGEST_ITEMS = 3;

/**
 * Anos citados na pergunta que têm registro; sem ano citado, os três mais
 * recentes com registro.
 */
export function selectPeriod(recordYears: number[], askedYears: number[]) {
  const registered = [...new Set(recordYears)].sort((a, b) => b - a);

  if (askedYears.length === 0) {
    return { years: registered.slice(0, PERIOD_IN_YEARS), missing: [] };
  }

  return {
    years: registered.filter((year) => askedYears.includes(year)),
    missing: askedYears.filter((year) => !registered.includes(year)),
  };
}

export function yearFact(
  kind: string,
  year: number,
  value: number,
  text: string,
): TopicFact {
  return { id: `${kind}_${year}`, kind, value, period: String(year), text };
}

export function sumOf<T>(records: T[], pick: (record: T) => number) {
  return records.reduce((sum, record) => sum + pick(record), 0);
}

/** Uma casa decimal, com vírgula: 1,3. */
export function ratio(numerator: number, denominator: number) {
  return (numerator / denominator)
    .toFixed(1)
    .replace('.', ',')
    .replace(/,0$/, '');
}

/** Itens com valor maior que zero, do maior para o menor. */
export function rank(items: { label: string; count: number }[]) {
  return items
    .filter((item) => item.count > 0)
    .sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'),
    );
}

export function describeLargest(items: { label: string; count: number }[]) {
  return joinList(
    items
      .slice(0, LARGEST_ITEMS)
      .map(({ label, count }) => `${label} (${count})`),
  );
}
