import { AssistantRequirementStatus } from "@repo/shared/responses/courseAssistant.response";

export const REQUIREMENT_STATUS: Record<
  AssistantRequirementStatus,
  { label: string; className: string }
> = {
  evidence: {
    label: "há indício",
    className: "bg-icon-green text-icon-green-foreground",
  },
  noEvidence: {
    label: "há dados, sem indício",
    className: "bg-icon-yellow text-icon-yellow-foreground",
  },
  noData: {
    label: "sem dados no sistema",
    className: "bg-tab text-secondary",
  },
};
