import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readExecutions, takeLock } from './evaluation-files';

const line = (questionId: string, strategy = 'function_calling') =>
  JSON.stringify({ round: 1, questionId, strategy });

describe('Evaluation files', () => {
  let folder: string;
  let file: string;

  beforeEach(() => {
    folder = mkdtempSync(path.join(tmpdir(), 'evaluation-'));
    file = path.join(folder, 'executions.jsonl');
  });

  it('EVAL-09 starts from nothing when no execution was recorded', () => {
    expect(readExecutions(file)).toEqual([]);
  });

  it('EVAL-09 drops the last line when an interruption cut it', () => {
    writeFileSync(file, `${line('Q01')}\n${line('Q02')}\n{"round":1,"quest`);

    expect(readExecutions(file).map(({ questionId }) => questionId)).toEqual([
      'Q01',
      'Q02',
    ]);
    // A próxima linha não pode ser escrita depois do pedaço cortado.
    expect(readFileSync(file, 'utf8')).toBe(`${line('Q01')}\n${line('Q02')}\n`);
  });

  it('EVAL-09 refuses a file with the same execution twice', () => {
    writeFileSync(file, `${line('Q01')}\n${line('Q01')}\n`);

    expect(() => readExecutions(file)).toThrow('1:Q01:function_calling');
  });

  it('EVAL-07 lets only one evaluation run at a time', () => {
    const release = takeLock(folder);

    expect(() => takeLock(folder)).toThrow(String(process.pid));
    release();
    expect(() => takeLock(folder)()).not.toThrow();
  });

  it('EVAL-09 takes over the lock of a process that no longer exists', () => {
    const { pid } = spawnSync('true');
    writeFileSync(path.join(folder, 'run.lock'), String(pid));

    takeLock(folder);

    expect(readFileSync(path.join(folder, 'run.lock'), 'utf8')).toBe(
      String(process.pid),
    );
  });
});
