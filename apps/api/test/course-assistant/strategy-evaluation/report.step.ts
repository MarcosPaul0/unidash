import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openChosenRun } from './finished-run';
import {
  type Batch,
  type Judgment,
  type JudgingKey,
  parseJudgments,
  readSample,
} from './judging';
import { isRehearsal } from './manifest';
import { buildReport, renderReport } from './report';

/** EVALUATION_ID=... pnpm evaluate:strategies report.step */
test('writes the report', () => {
  const { executions, questions, manifest, folder } = openChosenRun();
  const read = (name: string) => readFileSync(path.join(folder, name), 'utf8');
  const judgments = readdirSync(folder)
    .filter((name) => /^batch-\d+/.test(name))
    .flatMap((name) => {
      const judged = name.replace('batch', 'judgments');

      if (!existsSync(path.join(folder, judged))) {
        throw new Error(`Lote sem julgamento: ${name}`);
      }

      return parseJudgments(JSON.parse(read(name)) as Batch, {
        judgments: JSON.parse(read(judged)) as Judgment[],
      });
    });
  const isOnlyRehearsal = isRehearsal(manifest);

  const report = buildReport({
    executions,
    questions,
    judgments,
    key: JSON.parse(read('key.json')) as JudgingKey,
    sample: isOnlyRehearsal ? null : readSample(read('sample.md')),
    rounds: manifest.rounds,
    currentYear: manifest.currentYear,
    isRehearsal: isOnlyRehearsal,
  });

  writeFileSync(path.join(folder, 'report.md'), renderReport(report));
});
