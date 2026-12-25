import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { type Execution, executionKey } from './run-evaluation';

export const RUNS = path.resolve(
  __dirname,
  '../../../../../.specs/features/assistant-strategy-evaluation/runs',
);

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

/** Tira do arquivo a última linha, se uma interrupção a cortou. */
export function readExecutions(file: string): Execution[] {
  if (!existsSync(file)) {
    return [];
  }

  const text = readFileSync(file, 'utf8');
  const whole = text.slice(0, text.lastIndexOf('\n') + 1);

  if (whole !== text) {
    writeFileSync(file, whole);
  }

  const executions = whole
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Execution);
  const keys = executions.map(executionKey);
  const repeated = keys.find((key, index) => keys.indexOf(key) !== index);

  if (repeated) {
    throw new Error(`Execução repetida: ${repeated}`);
  }

  return executions;
}

/** Duas avaliações juntas disputariam o Ollama. Devolve como soltar a trava. */
export function takeLock(folder: string) {
  const file = path.join(folder, 'run.lock');

  if (existsSync(file)) {
    const pid = Number(readFileSync(file, 'utf8'));

    if (isRunning(pid)) {
      throw new Error(`Já há uma avaliação rodando, no processo ${pid}.`);
    }

    rmSync(file);
  }

  writeFileSync(file, String(process.pid), { flag: 'wx' });

  return () => rmSync(file);
}

function isRunning(pid: number) {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
}
