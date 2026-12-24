import type { AssistantFact, AssistantRequirement } from '@repo/shared';

export interface TopicFact extends AssistantFact {
  /** Tipo do fato, usado para ligar fatos a exigências. */
  kind: string;
  /** Zero significa "há registro, sem indício". */
  value: number;
}

export interface TopicRequirement {
  text: string;
  supportedBy: string[];
}

export interface TopicConcept {
  value: number;
  /** Faltam anos na janela: o conceito é um piso. */
  isMinimum: boolean;
}

export interface TopicEvidence {
  facts: TopicFact[];
  requirements: AssistantRequirement[];
  limitations: string[];
  concept?: TopicConcept;
}

export interface CollectEvidenceRequest {
  courseId: string;
  askedYears: number[];
  currentYear: number;
}

export abstract class AssistantTopic {
  abstract readonly id: string;
  abstract readonly label: string;
  abstract readonly indicator: string | null;
  /** O que o classificador lê para escolher o tema. */
  abstract readonly description: string;
  abstract readonly criterion: string | null;
  readonly instrumentVersion: string = '2017-10';

  protected abstract readonly requirements: TopicRequirement[];
  protected readonly fixedLimitations: string[] = [];

  abstract collect(request: CollectEvidenceRequest): Promise<TopicEvidence>;

  protected buildEvidence(
    facts: TopicFact[],
    limitations: string[] = [],
  ): TopicEvidence {
    const requirements = this.requirements.map(({ text, supportedBy }) => {
      const related = facts.filter((fact) => supportedBy.includes(fact.kind));
      const supporting = related.filter((fact) => fact.value > 0);

      if (supporting.length > 0) {
        return {
          text,
          status: 'evidence' as const,
          factIds: supporting.map((fact) => fact.id),
        };
      }

      return {
        text,
        status: related.length > 0 ? ('noEvidence' as const) : ('noData' as const),
        factIds: related.map((fact) => fact.id),
      };
    });

    const missing = requirements
      .filter((requirement) => requirement.status === 'noData')
      .map((requirement) => requirement.text);

    return {
      facts,
      requirements,
      limitations: [
        ...limitations,
        ...(missing.length > 0
          ? [`O sistema não tem dados sobre: ${missing.join('; ')}.`]
          : []),
        ...this.fixedLimitations,
      ],
    };
  }
}
