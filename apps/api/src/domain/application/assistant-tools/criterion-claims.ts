import type { Concept } from './assistant-tool';
import { numbersIn } from './numbers-in-text';

const SENTENCE_END = /(?<=[.!?;])\s+/;

const ATTENDANCE =
  /(?<!\p{L})(?:atend(?:e|em|eu|eram|id[oa]s?|endo)|cumpr(?:e|em|iu|iram|id[oa]s?|indo)|satisf(?:az|azem|ez|izeram|eit[oa]s?|azendo)|alcanç(?:a|am|ou|aram|ad[oa]s?|ando)|ating(?:e|em|iu|iram|id[oa]s?|indo)|(?:está|estão)\s+(?:adequad[oa]s?|de acordo|em conformidade))(?!\p{L})/giu;

/** "Sim, ..." ou "Não, ..." a uma pergunta sobre critério já é o veredito. */
const VERDICT = /^\s*(?:sim(?!\p{L})|não\s*[,.:;])/iu;

const CAVEAT =
  /não é possível|não permit(?:e|em)|se o curso|(?<!\p{L})indícios?(?!\p{L})/iu;

const GRADE = /(?<!\p{L})(?:(?:conceito|nota)s?(?!-se|\p{L})|graus?(?=\D{0,20}\d))/giu;
/** Conceito sem número: "conceito máximo". */
const NAMED_GRADE =
  /^\p{L}+\s(?:\p{L}+\s){0,3}(?:máxim[oa]|excelente|(?:in)?suficiente|(?:in)?satisfatóri[oa]|muito bo[ma]|bo[ma])(?!\p{L})/iu;

const MINIMUM = /pelo menos|no mínimo|ao menos/iu;
const REACHED = /^(?:alcanç|ating)/iu;

/** O texto diz que um critério é ou não atendido, o que só o INEP pode dizer. */
export function claimsCriterion(text: string, concept?: Concept) {
  if (VERDICT.test(text)) {
    return true;
  }

  return text
    .split(SENTENCE_END)
    .filter((sentence) => !CAVEAT.test(sentence))
    .some((sentence) =>
      [...sentence.matchAll(ATTENDANCE)].some(
        ([verb], index, matches) =>
          !(
            REACHED.test(verb) &&
            citesOnlyConcept(sentence.slice(matches[index].index), concept)
          ),
      ),
    );
}

/** O texto cita um conceito que não é o calculado para o 2.16. */
export function citesWrongConcept(text: string, concept?: Concept) {
  return text
    .split(SENTENCE_END)
    .some((sentence) =>
      [...sentence.matchAll(GRADE)].some((mention) =>
        gradeAfter(sentence, mention)
          ? !isCalculated(sentence, mention, concept)
          : NAMED_GRADE.test(sentence.slice(mention.index)),
      ),
    );
}

function citesOnlyConcept(text: string, concept?: Concept) {
  const mentions = [...text.matchAll(GRADE)];

  return (
    mentions.length > 0 &&
    mentions.every((mention) => isCalculated(text, mention, concept))
  );
}

function isCalculated(
  sentence: string,
  mention: RegExpExecArray,
  concept?: Concept,
) {
  const grade = gradeAfter(sentence, mention);

  return (
    concept !== undefined &&
    grade?.value === concept.value &&
    (!concept.isMinimum ||
      MINIMUM.test(
        sentence.slice(Math.max(0, mention.index - 25), grade.end),
      ))
  );
}

/** O número que vem logo depois de "conceito", com até 30 caracteres no meio. */
function gradeAfter(sentence: string, mention: RegExpExecArray) {
  const start = mention.index + mention[0].length;
  const [grade] = numbersIn(sentence.slice(start));

  if (!grade) {
    return undefined;
  }

  const distance = sentence.slice(start).indexOf(grade.text);

  return distance <= 30
    ? { value: grade.value, end: start + distance }
    : undefined;
}
