import { randomInt } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openChosenRun } from './finished-run';
import { prepareBatches, prepareSample } from './judging';

/** EVALUATION_ID=... pnpm evaluate:strategies judging.step */
test('prepares the texts for the judge and for the user', () => {
  const { executions, questions, folder } = openChosenRun();
  const write = (name: string, content: string) =>
    writeFileSync(path.join(folder, name), content);

  // Refazer trocaria os ids das notas e apagaria o que o usuário escreveu.
  if (['key.json', 'sample.md'].some((name) => existsSync(path.join(folder, name)))) {
    throw new Error(`Os textos já foram preparados: ${folder}`);
  }

  const { batches, key } = prepareBatches(
    executions,
    questions,
    randomInt(2 ** 31),
  );
  batches.forEach((batch, index) =>
    write(`batch-${index + 1}.json`, JSON.stringify(batch, null, 2)),
  );
  write('sample.md', prepareSample(batches, key.seed + 1));
  write('key.json', JSON.stringify(key, null, 2));
});
