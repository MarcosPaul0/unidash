const normalize = (text: string) =>
  ` ${text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;

/** Nome completo de um docente na pergunta, sem olhar acento, caixa ou pontuação. */
export function mentionsTeacher(question: string, teacherNames: string[]) {
  const normalizedQuestion = normalize(question);

  return teacherNames
    .map(normalize)
    .some((name) => name.trim() && normalizedQuestion.includes(name));
}
