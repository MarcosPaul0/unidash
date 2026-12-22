export type LanguageModelFailure = 'timeout' | 'unavailable' | 'invalidJson';

export class LanguageModelError extends Error {
  constructor(readonly reason: LanguageModelFailure) {
    super(`Language model failure: ${reason}`);
  }
}

export interface LanguageModelRequest {
  system: string;
  user: string;
  /** JSON Schema da resposta. Nem todo modelo o respeita: quem chama valida. */
  schema: Record<string, unknown>;
  signal: AbortSignal;
  /**
   * Recebe tudo o que o modelo já escreveu, a cada pedaço. Um provedor sem
   * streaming pode ignorá-la: a resposta completa ainda volta no fim.
   */
  onPartial?: (content: string) => void;
}

/** Strategy: cada provedor de LLM é uma implementação deste contrato. */
export abstract class LanguageModel {
  /** Devolve o JSON gerado; rejeita com LanguageModelError. */
  abstract generate(request: LanguageModelRequest): Promise<unknown>;
}
