import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import type { Execution } from './run-evaluation';

/** As respostas têm dados do curso e não podem ir para o git. */
export function assertOutsideGit(folder: string) {
  const { status } = spawnSync('git', ['check-ignore', '-q', folder], {
    cwd: __dirname,
  });

  if (status !== 0) {
    throw new Error(`O git não ignora ${folder}.`);
  }
}

export function appendExecution(file: string, execution: Execution) {
  appendFileSync(file, `${JSON.stringify(execution)}\n`);
}
