import type { AssistantTopic, TopicConcept, TopicEvidence } from './assistant-topic';
import type { WrittenAnswer } from './answer-writer';

// O modelo é instruído a copiar algarismos: quantidade por extenso não é conferível.
const SPELLED_QUANTITY = new RegExp(
  `(?<!\\p{L})(?:${[
    'zero|dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze',
    'quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte',
    'trinta|(?:quar|cinqu|sess|set|oit|nov)enta|cem|cento',
    '(?:duz|trez)ent[oa]s|(?:quatroc|quinh|seisc|setec|oitoc|novec)ent[oa]s',
    'mil|milhar(?:es)?|[mb]ilh(?:ão|ões)|dezenas?|centenas?|dúzias?',
    'dobro|duplo|dupla|triplo|quádruplo|metades?|terços?|quartos?|quintos?|décimos?',
  ].join('|')})(?!\\p{L})`,
  'iu',
);

const GRADE = /(?<!\p{L})(?:conceito|nota)s?(?!-se|\p{L})/giu;
const GRADE_VALUE = /^\D{0,20}?(\d+)/u;
const MINIMUM = /(?:pelo menos|no mínimo|ao menos)[^.\d]{0,15}$/iu;

export function isAnswerSupported(
  { text, factIds }: WrittenAnswer,
  topic: Pick<AssistantTopic, 'indicator'>,
  evidence: TopicEvidence,
) {
  const cited = evidence.facts.filter((fact) => factIds.includes(fact.id));
  const citesOnlyKnownFacts = factIds.length > 0 && cited.length === factIds.length;

  if (!text.trim() || !citesOnlyKnownFacts || SPELLED_QUANTITY.test(text)) {
    return false;
  }

  const content = withoutIndicators(text, topic.indicator);
  const known = new Set(
    cited.flatMap((fact) =>
      numbersIn(withoutIndicators(`${fact.text} ${fact.period}`, topic.indicator)),
    ),
  );

  return (
    numbersIn(content).every((number) => known.has(number)) &&
    gradesAreSupported(content, evidence.concept)
  );
}

/** Apaga o código só onde ele é referência: "1.7 estágios" é quantidade. */
function withoutIndicators(text: string, indicator: string | null) {
  const codes = (indicator?.match(/\d+\.\d+/g) ?? [])
    .map((code) => `${code.replace('.', '\\.')}(?!\\d|[.,]\\d)`)
    .join('|');

  return codes
    ? text.replace(
        new RegExp(
          `((?:indicador(?:es)?|critérios?)\\s+)(?:${codes})(?:\\s*(?:,|e)\\s*(?:${codes}))*`,
          'giu',
        ),
        '$1',
      )
    : text;
}

/** Números como texto, com vírgula decimal e sem ponto de milhar. */
function numbersIn(text: string) {
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((number) =>
    /^\d{1,3}(?:\.\d{3})+$/.test(number)
      ? number.replaceAll('.', '')
      : number.replace('.', ','),
  );
}

function gradesAreSupported(text: string, concept?: TopicConcept) {
  return [...text.matchAll(GRADE)].every((mention) => {
    const end = mention.index + mention[0].length;
    const value = GRADE_VALUE.exec(text.slice(end))?.[1];

    return (
      concept !== undefined &&
      Number(value) === concept.value &&
      (!concept.isMinimum || MINIMUM.test(text.slice(0, mention.index)))
    );
  });
}
