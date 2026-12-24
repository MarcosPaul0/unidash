const OLDEST_YEAR = 1900;

export function extractAskedYears(question: string, currentYear: number) {
  const years = (question.match(/(?<!\d)\d{4}(?!\d)/g) ?? [])
    .map(Number)
    .filter((year) => year >= OLDEST_YEAR && year <= currentYear);

  return [...new Set(years)].sort((a, b) => a - b);
}

/** "2024", "2023 e 2024", "2022, 2023 e 2024". */
export function joinList(items: (string | number)[]) {
  return items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
}
