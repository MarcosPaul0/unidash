import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import type { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';

const EVALUATED_FOLDERS = ['apps/api/src', 'packages/shared/src'];

/** O que não pode mudar entre o começo e o fim da avaliação. */
export interface Manifest {
  datasetHash: string;
  codeHash: string;
  model: string;
  modelDigest: string;
  ollamaVersion: string;
  timeLimitSeconds: number;
  /** As respostas dependem do ano corrente. */
  currentYear: number;
  courseId: string;
  /** Menos que o dataset inteiro é um ensaio. */
  questions: string[];
  rounds: number;
}

export const FULL_EVALUATION = { questions: 80, rounds: 3 };

/** Com menos perguntas ou rodadas, não decide nada. */
export function isRehearsal({
  questions,
  rounds,
}: Pick<Manifest, 'questions' | 'rounds'>) {
  return (
    questions.length !== FULL_EVALUATION.questions ||
    rounds !== FULL_EVALUATION.rounds
  );
}

/** O que foi medido no começo e é conferido durante a avaliação. */
export interface Baseline {
  sizeVram: number;
  fingerprint: string;
}

/** Recusa seguir se algo de `current` não é igual ao do começo. */
export function assertSame(manifest: Manifest, current: Partial<Manifest>) {
  const changed = (Object.keys(current) as (keyof Manifest)[]).filter(
    (field) =>
      JSON.stringify(manifest[field]) !== JSON.stringify(current[field]),
  );

  if (changed.length > 0) {
    throw new Error(`Mudou desde o começo da avaliação: ${changed.join(', ')}`);
  }
}

export function hashOf(content: string | Buffer) {
  return createHash('sha256').update(content).digest('hex');
}

/** Muda quando muda qualquer dado do curso que as tools mostram. */
export async function fingerprintOf(
  { tools }: AssistantToolCatalog,
  courseId: string,
  currentYear: number,
) {
  const results = await Promise.all(
    tools
      .filter(({ indicators }) => !indicators)
      .flatMap((tool) =>
        (['year', 'semester'] as const).map((groupBy) =>
          tool.run({
            courseId,
            currentYear,
            groupBy,
            // Com um ano no filtro, vêm todos os anos de ingresso.
            filters: { yearFrom: 1900 },
            includePeriodTotal: true,
          }),
        ),
      ),
  );

  return hashOf(JSON.stringify(results));
}

/** A versão do código avaliado, que precisa estar num commit. */
export function hashEvaluatedCode() {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: __dirname, encoding: 'utf8' }).trim();
  const changes = git(
    'status',
    '--porcelain',
    '--',
    ...EVALUATED_FOLDERS.map((folder) => `:/${folder}`),
  );

  if (changes) {
    throw new Error(`Faça o commit antes de avaliar:\n${changes}`);
  }

  return EVALUATED_FOLDERS.map((folder) =>
    git('rev-parse', `HEAD:${folder}`),
  ).join(':');
}
