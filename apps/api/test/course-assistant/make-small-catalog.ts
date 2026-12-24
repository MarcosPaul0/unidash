import type { AssistantTool } from '@/domain/application/assistant-tools/assistant-tool';
import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';

/** Uma tool de dados e uma de critérios, só para conferir o que vai ao modelo. */
export function makeSmallCatalog() {
  const run = () => Promise.reject(new Error('não executada neste teste'));
  const tools: AssistantTool[] = [
    { name: 'get_works', label: 'TCC', description: 'Works.', run },
    {
      name: 'get_criterion',
      label: 'INEP',
      description: 'Criteria.',
      indicators: ['1.7', '2.16'],
      run,
    },
  ];

  return new AssistantToolCatalog(tools);
}
