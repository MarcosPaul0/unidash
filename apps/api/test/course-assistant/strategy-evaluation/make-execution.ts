import type { Execution } from './run-evaluation';

/** Uma execução certa, para os testes mudarem só o que interessa. */
export function makeExecution(change: Partial<Execution> = {}): Execution {
  return {
    round: 1,
    questionId: 'Q01',
    strategy: 'structured_output',
    position: 1,
    rawCalls: [{ name: 'get_completion_work', arguments: { yearFrom: 2024 } }],
    effective: [{ tool: 'get_completion_work', filters: { yearFrom: 2024 } }],
    status: 'answered',
    text: 'Houve 16 defesas em 2024.',
    consultedData: [
      {
        label: 'TCC',
        period: '2024',
        values: [{ id: 'defesas', label: 'Defesas', value: '16' }],
      },
    ],
    toolResults: ['{"records":[{"year":2024,"semestersWithRecords":["first"]}]}'],
    failure: null,
    latencyMs: 7_000,
    calls: [],
    ...change,
  };
}
