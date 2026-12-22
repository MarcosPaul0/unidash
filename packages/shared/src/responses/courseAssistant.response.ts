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

/** A resposta chega em linhas, um evento por linha; "answer" é sempre a última. */
export type CourseAssistantEvent =
  /** Resposta sem texto e sem fatos citados, enquanto o modelo escreve. */
  | { type: "facts"; answer: CourseAssistantAnswer }
  /** Texto conferido até aqui, não só o trecho novo. */
  | { type: "text"; text: string }
  | { type: "answer"; answer: CourseAssistantAnswer };
