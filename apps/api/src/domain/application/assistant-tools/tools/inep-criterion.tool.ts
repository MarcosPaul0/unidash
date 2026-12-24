import { Injectable } from '@nestjs/common';
import {
  AssistantTool,
  type ToolRequest,
  type ToolResult,
} from '../assistant-tool';
import { INEP_CRITERIA } from '../inep-criteria';

@Injectable()
export class InepCriterionTool extends AssistantTool {
  readonly name = 'get_inep_criterion';
  readonly label = 'Critérios do INEP';
  readonly description = `Text of an INEP evaluation criterion. Use when the question asks about INEP, quality, adequacy or a grade (conceito). Indicators: ${INEP_CRITERIA.map(({ indicator, subject }) => `${indicator} ${subject}`).join(', ')}.`;
  readonly indicators = INEP_CRITERIA.map(({ indicator }) => indicator);

  run({ indicator }: ToolRequest): Promise<ToolResult> {
    return Promise.resolve({
      tool: this.name,
      category: 'inep_criterion (critério do INEP)',
      label: this.label,
      yearsWithRecords: [],
      records: [],
      periodValues: [],
      criterion: INEP_CRITERIA.find((item) => item.indicator === indicator),
      isFallback: false,
      omittedYears: [],
      limitations: [],
    });
  }
}
