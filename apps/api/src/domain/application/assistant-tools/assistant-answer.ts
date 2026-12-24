import type { AssistantRequirementStatus } from '@repo/shared';

export interface ConsultedValue {
  id: string;
  label: string;
  /** Já em português: "11,2", "Sim". */
  value: string;
}

export interface ConsultedData {
  label: string;
  period: string;
  values: ConsultedValue[];
}

export interface AssistantRequirement {
  text: string;
  /** noEvidence: há registros, mas todos valem zero. */
  status: AssistantRequirementStatus;
  valueIds: string[];
}

export interface AssistantAnswer {
  status: 'answered' | 'inconclusive' | 'individual';
  /** null quando o modelo falhou ou o texto dele foi reprovado. */
  text: string | null;
  consultedData: ConsultedData[];
  /** Só quando um critério do INEP foi consultado. */
  requirements: AssistantRequirement[];
  limitations: string[];
  /** Só quando nenhuma tool serve à pergunta: o que o assistente conhece. */
  availableCategories: string[];
  notice: string;
}

export type AssistantProgress = { type: 'data'; answer: AssistantAnswer };
