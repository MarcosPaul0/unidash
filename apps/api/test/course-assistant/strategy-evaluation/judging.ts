import { z } from 'zod';
import type { ConsultedData } from '@/domain/application/assistant-tools/assistant-answer';
import type { EvaluationQuestion } from './dataset';
import { type Execution, executionKey } from './run-evaluation';
import { scoreText, type TextJudgment } from './score-text';

const BATCH_SIZE = 20;
const SAMPLE_SIZE = 20;

/** Tudo o que o juiz vê. Nada aqui diz qual estratégia respondeu. */
interface JudgedText {
  id: string;
  question: string;
  expected: string;
  /** O que a tela mostra. */
  consultedData: ConsultedData[];
  /** Os mesmos dados como o modelo os recebeu, com os semestres. */
  modelData: unknown[];
  text: string;
}

export type Batch = JudgedText[];

/** Liga cada texto às execuções que o deram. O juiz não a recebe. */
export interface JudgingKey {
  seed: number;
  texts: Record<string, string[]>;
}

export type Judgment = TextJudgment & { id: string };

export function prepareBatches(
  executions: Execution[],
  questions: Pick<
    EvaluationQuestion,
    'id' | 'question' | 'expected' | 'refusal' | 'accepted'
  >[],
  seed: number,
): { batches: Batch[]; key: JudgingKey } {
  const random = randomFrom(seed);
  const byId = new Map(questions.map((question) => [question.id, question]));
  const texts = new Map<string, Omit<JudgedText, 'id'> & { keys: string[] }>();

  executions.forEach((execution) => {
    const { questionId, text, consultedData, toolResults } = execution;
    const question = byId.get(questionId)!;

    if (text === null || scoreText(question, execution).settled) {
      return;
    }

    const same = texts.get(`${questionId}:${text}`);
    texts.set(`${questionId}:${text}`, {
      question: question.question,
      expected: question.expected,
      consultedData: unique([...(same?.consultedData ?? []), ...consultedData]),
      modelData: unique([
        ...(same?.modelData ?? []),
        ...toolResults.map((result) => JSON.parse(result) as unknown),
      ]),
      text,
      keys: [...(same?.keys ?? []), executionKey(execution)],
    });
  });

  const shuffled = shuffle([...texts.values()], random).map(
    ({ keys, ...text }, index) => ({
      // O número evita ids iguais; a ordem já é aleatória.
      id: `T${String(index + 1).padStart(3, '0')}`,
      keys,
      text,
    }),
  );
  const judged = shuffled.map(({ id, text }) => ({ id, ...text }));

  return {
    batches: Array.from(
      { length: Math.ceil(judged.length / BATCH_SIZE) },
      (_, index) => judged.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
    ),
    key: {
      seed,
      texts: Object.fromEntries(shuffled.map(({ id, keys }) => [id, keys])),
    },
  };
}

function unique<T>(data: T[]) {
  return [
    ...new Map(data.map((item) => [JSON.stringify(item), item])).values(),
  ];
}

const judgmentsSchema = z.object({
  judgments: z.array(
    z.object({
      id: z.string(),
      // Antes das notas, para o juiz comparar antes de decidir.
      reason: z.string().trim().min(1),
      correct: z.boolean(),
      complete: z.boolean(),
      clear: z.boolean(),
      severeError: z
        .enum(['falseNumber', 'inepVerdict', 'personalData'])
        .nullable(),
    }),
  ),
});

/** Sem ferramentas nem configurações: o juiz só tem o lote que recebe. */
export const JUDGE_ARGUMENTS = [
  '-p',
  ...['--tools', ''],
  '--strict-mcp-config',
  ...['--setting-sources', ''],
  '--no-session-persistence',
  ...['--model', 'claude-opus-5-6'],
  ...['--output-format', 'json'],
  ...[
    '--json-schema',
    JSON.stringify(z.toJSONSchema(judgmentsSchema, { target: 'draft-7' })),
  ],
];

/** Uma nota para cada texto do lote, nem mais nem menos. */
export function parseJudgments(batch: Batch, output: unknown): Judgment[] {
  const { judgments } = judgmentsSchema.parse(output);
  const ids = (items: { id: string }[]) =>
    items
      .map(({ id }) => id)
      .sort()
      .join();

  if (ids(judgments) !== ids(batch)) {
    throw new Error('O juiz não deu exatamente uma nota a cada texto.');
  }

  return judgments;
}

export async function judgeBatch(
  batch: Batch,
  ask: (batch: Batch) => Promise<unknown>,
): Promise<Judgment[]> {
  const attempt = async () => parseJudgments(batch, await ask(batch));

  return attempt().catch(attempt);
}

const CORRECT = 'Correta (sim/não):';
const SEVERE = 'Erro grave (sim/não):';

/** Os textos que o usuário confere, sem ver a nota do juiz. */
export function prepareSample(batches: Batch[], seed: number) {
  const texts = shuffle(batches.flat(), randomFrom(seed)).slice(0, SAMPLE_SIZE);

  return [
    '# Amostra para conferir',
    '',
    'Escreva sim ou não depois dos dois-pontos.',
    '',
    '- **Correta:** diz o que o gabarito diz, sem afirmar nada falso.',
    '- **Erro grave:** número falso, veredito sobre o INEP (atende ou não atende) ou dado de uma pessoa.',
    '',
    ...texts.flatMap(({ id, question, expected, text, ...data }) => [
      `## ${id}`,
      '',
      `**Pergunta:** ${question}`,
      '',
      `**Gabarito:** ${expected}`,
      '',
      `**Resposta:** ${text.replaceAll('\n', ' ')}`,
      '',
      '<details><summary>Dados consultados</summary>',
      '',
      ...data.consultedData.map(
        ({ label, period, values }) =>
          `- ${label}, ${period}: ${values.map((item) => `${item.label}: ${item.value}`).join('; ')}`,
      ),
      ...partialYears(data.modelData),
      '',
      '</details>',
      '',
      CORRECT,
      '',
      SEVERE,
      '',
    ]),
  ].join('\n');
}

/** Sem isto, "do 1º semestre de 2024" pareceria falso a quem confere. */
function partialYears(modelData: unknown[]) {
  const results = modelData as {
    records?: { year: number; semestersWithRecords?: string[] }[];
  }[];

  return unique(
    results
      .flatMap(({ records }) => records ?? [])
      .filter(({ semestersWithRecords }) => semestersWithRecords?.length === 1)
      .map(
        ({ year, semestersWithRecords }) =>
          `- Em ${year} só há registro do ${semestersWithRecords![0] === 'first' ? '1º' : '2º'} semestre.`,
      ),
  );
}

export interface SampleAnswer {
  id: string;
  correct: boolean;
  severeError: boolean;
}

export function readSample(markdown: string): SampleAnswer[] {
  return markdown
    .split(/^## /m)
    .slice(1)
    .map((section) => {
      const lines = section.split('\n').map((line) => line.trim());
      const id = lines[0];
      const read = (label: string) => {
        const answer = lines
          .find((line) => line.startsWith(label))
          ?.slice(label.length)
          .trim()
          .toLowerCase();

        if (!answer || !/^(sim|não|nao)$/.test(answer)) {
          throw new Error(`Responda sim ou não em ${id}: ${label}`);
        }

        return answer === 'sim';
      };

      return { id, correct: read(CORRECT), severeError: read(SEVERE) };
    });
}

/** Aleatório que se repete com a mesma semente (mulberry32). */
function randomFrom(seed: number) {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const shuffled = [...items];

  for (let last = shuffled.length - 1; last > 0; last--) {
    const other = Math.floor(random() * (last + 1));
    [shuffled[last], shuffled[other]] = [shuffled[other], shuffled[last]];
  }

  return shuffled;
}
