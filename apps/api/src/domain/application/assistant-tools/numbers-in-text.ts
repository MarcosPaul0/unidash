/** Número escrito num texto em português. */
export interface WrittenNumber {
  text: string;
  /** null quando não dá para saber o valor: "10 mil", "vinte e seis", "metade". */
  value: number | null;
  decimals: number;
}

const SPELLED_VALUES: Record<string, number> = {
  ...{ dois: 2, duas: 2, três: 3, quatro: 4, cinco: 5, seis: 6, sete: 7 },
  ...{ oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13 },
  ...{ quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17 },
  ...{ dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40 },
  ...{ cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 },
};

const UNVERIFIABLE = [
  'zero|cem|cento|(?:duz|trez)ent[oa]s',
  '(?:quatroc|quinh|seisc|setec|oitoc|novec)ent[oa]s',
  'mil|milhar(?:es)?|[mb]ilh(?:ão|ões)|dezenas?|centenas?|dúzias?',
  'dobro|duplo|dupla|triplo|quádruplo|metades?|terços?|quartos?|quintos?|décimos?',
].join('|');

const DIGITS = '\\d+(?:[.,]\\d+)*';
const WORD = `(?<!\\p{L})(?:${Object.keys(SPELLED_VALUES).join('|')}|${UNVERIFIABLE})(?!\\p{L})`;

/** Em algarismos, ou por extenso com uma ou mais palavras: "vinte e seis". */
const NUMBER = new RegExp(`${DIGITS}|${WORD}(?:(?:\\s+e)?\\s+${WORD})*`, 'giu');

export function numbersIn(text: string): WrittenNumber[] {
  // "2022,2023" é uma lista de anos, não um decimal.
  const separated = text.replace(/(\d),(?=\d{4}(?!\d))/g, '$1, ');

  return (separated.match(NUMBER) ?? []).map(toNumber);
}

function toNumber(text: string): WrittenNumber {
  if (/\p{L}/u.test(text)) {
    return {
      text,
      value: SPELLED_VALUES[text.toLowerCase()] ?? null,
      decimals: 0,
    };
  }

  const isGrouped = /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(text);
  const digits = (isGrouped ? text.replaceAll('.', '') : text).replace(',', '.');
  const value = Number(digits);

  return {
    text,
    value: Number.isNaN(value) ? null : value,
    decimals: digits.split('.')[1]?.length ?? 0,
  };
}
