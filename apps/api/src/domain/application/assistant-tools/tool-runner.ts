import { Injectable } from '@nestjs/common';
import type { ToolResult } from './assistant-tool';
import { AssistantToolCatalog } from './assistant-tool-catalog';
import type { PlannedCall } from './tool-planner';

@Injectable()
export class ToolRunner {
  constructor(private catalog: AssistantToolCatalog) {}

  run(calls: PlannedCall[], courseId: string): Promise<ToolResult[]> {
    const names = [...new Set(calls.map(({ tool }) => tool))];

    return Promise.all(
      this.catalog.tools
        .filter(({ name }) => names.includes(name))
        .map((tool) => tool.run({ courseId })),
    );
  }
}
