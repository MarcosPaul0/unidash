export const ANSWER_PREFIX =
  'Com base nos dados do sistema, podemos inferir que';

export function withPrefix(text: string) {
  return `${ANSWER_PREFIX} ${text}`;
}

/** O modelo pode repetir a frase inicial, que é o código quem escreve. */
export function removePrefix(text: string) {
  const trimmed = text.trim();
  const withoutPrefix = trimmed
    .toLowerCase()
    .startsWith(ANSWER_PREFIX.toLowerCase())
    ? trimmed.slice(ANSWER_PREFIX.length).replace(/^[\s,:]+/, '')
    : trimmed;

  // Siglas como "NDE" continuam em maiúsculas.
  return /^\p{Lu}(\p{Ll}|\s|$)/u.test(withoutPrefix)
    ? withoutPrefix.charAt(0).toLowerCase() + withoutPrefix.slice(1)
    : withoutPrefix;
}
