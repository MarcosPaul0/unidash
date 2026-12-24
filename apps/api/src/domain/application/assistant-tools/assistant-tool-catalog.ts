import type { AssistantTool } from './assistant-tool';

export class AssistantToolCatalog {
  constructor(readonly tools: AssistantTool[]) {}

  findByName(name: string): AssistantTool | null {
    return this.tools.find((tool) => tool.name === name) ?? null;
  }
}
