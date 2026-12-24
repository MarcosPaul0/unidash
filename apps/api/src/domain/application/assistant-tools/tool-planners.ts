import type { ToolPlanner, ToolSelection } from './tool-planner';

/** As estratégias, pelo nome. Uma falha nunca passa para a outra. */
export class ToolPlanners {
  constructor(
    private planners: Record<ToolSelection, ToolPlanner>,
    private configured: ToolSelection,
  ) {}

  get(selection: ToolSelection = this.configured): ToolPlanner {
    return this.planners[selection];
  }
}
