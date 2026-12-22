import type { WrittenAnswer } from './answer-writer';

// Os fatos precisam estar completos antes do texto; um escape cortado no fim fica de fora.
const PARTIAL_ANSWER =
  /^\s*\{\s*"fatos"\s*:\s*(\[[^\]]*\])\s*,\s*"texto"\s*:\s*"((?:[^"\\]|\\u[\da-f]{4}|\\[^u])*)/iu;

/**
 * Lê o JSON que o modelo ainda escreve. Só devolve palavras inteiras e segura
 * os números do fim, porque "10" ainda pode virar "10 mil". Nunca lança.
 */
export function readPartialAnswer(content: string): WrittenAnswer | null {
  const [, factIds, text] = PARTIAL_ANSWER.exec(content) ?? [];

  if (!factIds) {
    return null;
  }

  try {
    const words = (JSON.parse(`"${text}"`) as string).split(/\s+/).slice(0, -1);

    while (/\d/.test(words.at(-1) ?? '')) {
      words.pop();
    }

    return words.length > 0
      ? { text: words.join(' '), factIds: [...new Set(JSON.parse(factIds) as string[])] }
      : null;
  } catch {
    return null;
  }
}
