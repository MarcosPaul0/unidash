import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { TOOL_SELECTIONS } from '@/domain/application/assistant-tools/tool-planner';
import type { EvaluationQuestion } from './dataset';
import { readExecutions, RUNS } from './evaluation-files';
import {
  assertSame,
  type Baseline,
  hashEvaluatedCode,
  hashOf,
  type Manifest,
} from './manifest';

/** Só abre uma avaliação inteira, válida e do código e gabarito atuais. */
export function openFinishedRun(
  folder: string,
  current: Pick<Manifest, 'datasetHash' | 'codeHash'>,
) {
  const read = <T>(name: string) =>
    JSON.parse(readFileSync(path.join(folder, name), 'utf8')) as T;

  if (!existsSync(path.join(folder, 'finished.json'))) {
    throw new Error(`A avaliação não terminou: ${folder}`);
  }

  if (!read<{ valid: boolean }>('finished.json').valid) {
    throw new Error('Avaliação inválida: os dados do curso mudaram.');
  }

  const manifest = read<Manifest & Baseline>('manifest.json');
  assertSame(manifest, current);

  const executions = readExecutions(path.join(folder, 'executions.jsonl'));
  const total =
    manifest.questions.length * manifest.rounds * TOOL_SELECTIONS.length;

  if (executions.length !== total) {
    throw new Error(`Só há ${executions.length} de ${total} execuções.`);
  }

  return { executions, manifest };
}

/** A avaliação de EVALUATION_ID, com as perguntas que ela fez. */
export function openChosenRun() {
  if (!process.env.EVALUATION_ID) {
    throw new Error('Informe EVALUATION_ID.');
  }

  const folder = path.join(RUNS, process.env.EVALUATION_ID);
  const dataset = readFileSync(path.join(__dirname, 'dataset.json'), 'utf8');
  const run = openFinishedRun(folder, {
    datasetHash: hashOf(dataset),
    codeHash: hashEvaluatedCode(),
  });
  // Já validado quando a avaliação começou, e o hash é o mesmo.
  const questions = (JSON.parse(dataset) as EvaluationQuestion[]).filter(
    ({ id }) => run.manifest.questions.includes(id),
  );

  return { ...run, questions, folder };
}
