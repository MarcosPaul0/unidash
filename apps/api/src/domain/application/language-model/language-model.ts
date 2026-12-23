export type LanguageModelFailure = 'timeout' | 'unavailable' | 'invalidJson';

export class LanguageModelError extends Error {
  constructor(readonly reason: LanguageModelFailure) {
    super(`Language model failure: ${reason}`);
  }
}

export interface TextRequest {
  system: string;
  user: string;
  signal: AbortSignal;
  /**
   * Recebe tudo o que o modelo já escreveu, a cada pedaço. Um provedor sem
   * streaming pode ignorá-la: a resposta completa ainda volta no fim.
   */
  onPartial?: (content: string) => void;
}

export interface LanguageModelRequest extends TextRequest {
  /** JSON Schema da resposta. Nem todo modelo o respeita: quem chama valida. */
  schema: Record<string, unknown>;
}

/** Strategy: cada provedor de LLM é uma implementação deste contrato. */
export abstract class LanguageModel {
  /** Devolve o JSON gerado; rejeita com LanguageModelError. */
  abstract generate(request: LanguageModelRequest): Promise<unknown>;

  /** Raciocina e devolve só o texto final; rejeita com LanguageModelError. */
  abstract write(request: TextRequest): Promise<string>;
}
