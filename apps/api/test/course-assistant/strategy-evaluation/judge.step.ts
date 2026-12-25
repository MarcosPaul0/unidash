import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openChosenRun } from './finished-run';
import { type Batch, JUDGE_ARGUMENTS, judgeBatch } from './judging';

/**
 * Manda cada lote ao Claude, sem ferramentas e de uma pasta vazia. Usa a
 * conta do Claude Code. Interrompido, continua dos lotes que faltam.
 *
 *   EVALUATION_ID=... pnpm evaluate:strategies judge.step
 */
test('judges every batch', { timeout: 7_200_000 }, async () => {
  const { folder } = openChosenRun();
  const batches = readdirSync(folder).filter((name) => /^batch-\d+/.test(name));

  if (!existsSync(path.join(folder, 'key.json'))) {
    throw new Error('Prepare os textos antes, com judging.step.');
  }

  for (const name of batches) {
    const file = path.join(folder, name.replace('batch', 'judgments'));

    if (!existsSync(file)) {
      const batch = JSON.parse(
        readFileSync(path.join(folder, name), 'utf8'),
      ) as Batch;
      const judgments = await judgeBatch(batch, askClaude);
      writeFileSync(file, JSON.stringify(judgments, null, 2));
    }
  }
});

async function askClaude(batch: Batch): Promise<unknown> {
  const emptyFolder = mkdtempSync(path.join(tmpdir(), 'judge-'));

  try {
    const output = await new Promise<string>((resolve, reject) => {
      const claude = spawn(
        'claude',
        [
          ...JUDGE_ARGUMENTS,
          '--system-prompt-file',
          path.join(__dirname, 'judge-brief.md'),
        ],
        { cwd: emptyFolder, stdio: ['pipe', 'pipe', 'inherit'] },
      );
      let text = '';
      claude.stdout.setEncoding('utf8').on('data', (chunk) => (text += chunk));
      claude.on('error', reject);
      claude.on('close', () => resolve(text));
      claude.stdin.end(JSON.stringify(batch));
    });
    const { is_error, result, structured_output } = JSON.parse(output) as {
      is_error: boolean;
      result: string;
      structured_output: unknown;
    };

    if (is_error) {
      throw new Error(`O juiz falhou: ${result}`);
    }

    return structured_output;
  } finally {
    rmSync(emptyFolder, { recursive: true });
  }
}
