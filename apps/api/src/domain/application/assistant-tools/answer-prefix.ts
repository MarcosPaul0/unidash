export const ANSWER_PREFIX =
  'Com base nos dados do sistema, podemos inferir que';

/** A frase inicial, inteira ou só uma das metades. */
const REPEATED_PREFIX =
  /^(?:com base nos dados(?: do sistema| fornecidos| disponíveis)?(?:\s*[,:]\s*|\s+(?=podemos)))?(?:(?:podemos|é possível) inferir que[\s,:]*)?/iu;

export function withPrefix(text: string) {
  return `${ANSWER_PREFIX} ${text}`;
}

/** O modelo pode repetir a frase inicial, que é o código quem escreve. */
export function removePrefix(text: string) {
  const withoutPrefix = text
    .trim()
    .replace(REPEATED_PREFIX, '')
    .replace(/^com base nos dados (?:do ano )?de (\d{4}),/iu, 'em $1,')
    .replace(/^com base nos dados (?=de \d{4} a \d{4},)/iu, '');

  // Siglas como "NDE" continuam em maiúsculas.
  return /^\p{Lu}(\p{Ll}|\s|$)/u.test(withoutPrefix)
    ? withoutPrefix.charAt(0).toLowerCase() + withoutPrefix.slice(1)
    : withoutPrefix;
}
