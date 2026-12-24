import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openFinishedRun } from './finished-run';
import { makeExecution } from './make-execution';

const CURRENT = { datasetHash: 'gabarito', codeHash: 'código' };

describe('Finished run', () => {
  let folder: string;

  const write = (name: string, content: string) =>
    writeFileSync(path.join(folder, name), content);
  const writeExecutions = (...executions: object[]) =>
    write(
      'executions.jsonl',
      executions.map((execution) => `${JSON.stringify(execution)}\n`).join(''),
    );

  beforeEach(() => {
    folder = mkdtempSync(path.join(tmpdir(), 'run-'));
    write(
      'manifest.json',
      JSON.stringify({ ...CURRENT, questions: ['Q01'], rounds: 1 }),
    );
    write('finished.json', '{"valid":true}');
    writeExecutions(
      makeExecution(),
      makeExecution({ strategy: 'function_calling' }),
    );
  });

  it('EVAL-10 opens the executions and the conditions of the evaluation', () => {
    const { executions, manifest } = openFinishedRun(folder, CURRENT);

    expect(executions.map(({ strategy }) => strategy)).toEqual([
      'structured_output',
      'function_calling',
    ]);
    expect(manifest.rounds).toBe(1);
  });

  it('EVAL-08 refuses an evaluation whose course data changed', () => {
    write('finished.json', '{"valid":false}');

    expect(() => openFinishedRun(folder, CURRENT)).toThrow('inválida');
  });

  it.each(['datasetHash', 'codeHash'])(
    'EVAL-03 refuses the report when %s changed',
    (field) => {
      expect(() =>
        openFinishedRun(folder, { ...CURRENT, [field]: 'outro' }),
      ).toThrow(field);
    },
  );

  it('EVAL-17 refuses an evaluation that did not end or lost an execution', () => {
    writeExecutions(makeExecution());
    expect(() => openFinishedRun(folder, CURRENT)).toThrow('1 de 2');

    expect(() =>
      openFinishedRun(mkdtempSync(path.join(tmpdir(), 'run-')), CURRENT),
    ).toThrow('não terminou');
  });
});
