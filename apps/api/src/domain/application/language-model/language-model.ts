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
}

/** Strategy: cada provedor de LLM é uma implementação deste contrato. */
export abstract class LanguageModel {
  /** Devolve o JSON gerado; rejeita com LanguageModelError. */
  abstract generate(request: LanguageModelRequest): Promise<unknown>;
}
