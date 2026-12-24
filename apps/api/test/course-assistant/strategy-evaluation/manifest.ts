import { execFileSync } from 'node:child_process';

const EVALUATED_FOLDERS = ['apps/api/src', 'packages/shared/src'];

/** Em que condições a avaliação rodou. */
export interface Manifest {
  codeHash: string;
  model: string;
  modelDigest: string;
  ollamaVersion: string;
  timeLimitSeconds: number;
  /** As respostas dependem do ano corrente. */
  currentYear: number;
  courseId: string;
  /** Quanto do modelo está na GPU. */
  sizeVram: number;
  rounds: number;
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
