import { Injectable } from '@nestjs/common';
import { LanguageModel, type ToolCall } from '../language-model/language-model';
import { AssistantToolCatalog } from './assistant-tool-catalog';
import {
  PERIOD_FILTERS,
  PLANNING_TASK,
  type PlannedCall,
  parsePlan,
  planningRules,
  ToolPlanner,
} from './tool-planner';

/** As tools vão no campo próprio do provedor, e o modelo as chama. */
@Injectable()
export class FunctionCallingPlanner implements ToolPlanner {
  constructor(
    private languageModel: LanguageModel,
    private catalog: AssistantToolCatalog,
  ) {}

  async plan(question: string, signal: AbortSignal): Promise<PlannedCall[]> {
    const calls = await this.languageModel.callTools({
      system: [
        PLANNING_TASK,
        ...planningRules('Do not call any tool'),
      ].join('\n'),
      user: question,
      tools: this.catalog.tools.map(({ name, description, indicators }) => ({
        name,
        description,
        parameters: {
          type: 'object',
          properties: indicators
            ? { indicator: { type: 'string', enum: indicators } }
            : PERIOD_FILTERS,
          required: indicators ? ['indicator'] : [],
        },
      })),
      signal,
    });

    return parsePlan(
      {
        calls: calls.map((call) => ({
          ...withoutNulls(call.arguments),
          tool: call.name,
        })),
      },
      this.catalog,
    );
  }
}

/** O modelo manda `null` num filtro que não quer usar. */
function withoutNulls(args: ToolCall['arguments']) {
  return Object.fromEntries(
    Object.entries(args).filter(([, value]) => value !== null),
  );
}
