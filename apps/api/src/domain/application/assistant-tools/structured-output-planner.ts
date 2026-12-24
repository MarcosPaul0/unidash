import { Injectable } from '@nestjs/common';
import { LanguageModel } from '../language-model/language-model';
import { AssistantToolCatalog } from './assistant-tool-catalog';
import {
  MAX_CALLS,
  PERIOD_FILTERS,
  PLANNING_TASK,
  type PlannedCall,
  parsePlan,
  planningRules,
  ToolPlanner,
} from './tool-planner';

/** As tools vão no prompt, e o modelo escreve o plano num JSON com schema. */
@Injectable()
export class StructuredOutputPlanner implements ToolPlanner {
  constructor(
    private languageModel: LanguageModel,
    private catalog: AssistantToolCatalog,
  ) {}

  async plan(question: string, signal: AbortSignal): Promise<PlannedCall[]> {
    const { tools } = this.catalog;

    const output = await this.languageModel.generate({
      system: [
        PLANNING_TASK,
        'Tools:',
        ...tools.map(({ name, description }) => `- ${name}: ${description}`),
        ...planningRules('Return an empty list'),
      ].join('\n'),
      user: question,
      schema: {
        type: 'object',
        properties: {
          calls: {
            type: 'array',
            maxItems: MAX_CALLS,
            items: {
              anyOf: tools.map(({ name, indicators }) => ({
                type: 'object',
                properties: {
                  tool: { type: 'string', enum: [name] },
                  ...(indicators
                    ? { indicator: { type: 'string', enum: indicators } }
                    : PERIOD_FILTERS),
                },
                required: indicators ? ['tool', 'indicator'] : ['tool'],
              })),
            },
          },
        },
        required: ['calls'],
      },
      signal,
    });

    return parsePlan(output, this.catalog);
  }
}
