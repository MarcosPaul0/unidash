export const OPERATIONS = [
  'sum',
  'average',
  'difference',
  'ratio',
  'percentage',
  'percentage_change',
] as const;

export interface Calculation {
  operation: (typeof OPERATIONS)[number];
  values: number[];
}

/** O resultado exato, ou null quando a conta não existe. */
export function calculate({ operation, values }: Calculation): number | null {
  const result = compute(operation, values);

  return result !== null && Number.isFinite(result) ? result : null;
}

function compute(operation: Calculation['operation'], values: number[]) {
  const sum = values.reduce((total, value) => total + value, 0);

  if (operation === 'sum' || operation === 'average') {
    const divisor = operation === 'sum' ? 1 : values.length;

    return values.length > 0 ? sum / divisor : null;
  }

  if (values.length !== 2) {
    return null;
  }

  const [a, b] = values;

  switch (operation) {
    case 'difference':
      return a - b;
    case 'ratio':
      return a / b;
    case 'percentage':
      // A parte não é maior que o todo: a base está errada.
      return a > b ? null : (a / b) * 100;
    case 'percentage_change':
      return ((b - a) / a) * 100;
  }
}

/** A conta como a tela a mostra: "13 ÷ 100 × 100". */
export function describeCalculation({ operation, values }: Calculation) {
  const [a, b] = values.map((value) => value.toLocaleString('pt-BR'));
  const sum = values.map((value) => value.toLocaleString('pt-BR')).join(' + ');

  switch (operation) {
    case 'sum':
      return sum;
    case 'average':
      return `(${sum}) ÷ ${values.length}`;
    case 'difference':
      return `${a} − ${b}`;
    case 'ratio':
      return `${a} ÷ ${b}`;
    case 'percentage':
      return `${a} ÷ ${b} × 100`;
    case 'percentage_change':
      return `(${b} − ${a}) ÷ ${a} × 100`;
  }
}

export function isPercentage({ operation }: Calculation) {
  return operation === 'percentage' || operation === 'percentage_change';
}
