export type AssistantFact = {
  id: string;
  text: string;
  period: string;
};

export type AssistantRequirementStatus = "evidence" | "noEvidence" | "noData";

export type AssistantRequirement = {
  text: string;
  /** noEvidence: há registros, mas todos valem zero. */
  status: AssistantRequirementStatus;
  factIds: string[];
};

export type CourseAssistantAnswerStatus =
  | "answered"
  | "inconclusive"
  | "unknownTopic"
  | "individual";

export interface CourseAssistantAnswer {
  status: CourseAssistantAnswerStatus;
  topic: { id: string; label: string; indicator: string | null } | null;
  /** null quando o modelo falhou ou o texto dele foi reprovado. */
  text: string | null;
  facts: AssistantFact[];
  citedFactIds: string[];
  requirements: AssistantRequirement[];
  limitations: string[];
  availableTopics: string[];
  notice: string;
}
