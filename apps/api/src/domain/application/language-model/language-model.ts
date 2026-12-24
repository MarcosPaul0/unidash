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

export interface ToolDefinition {
  name: string;
  description: string;
  /** JSON Schema dos argumentos. Nem todo modelo o respeita: quem chama valida. */
  parameters: Record<string, unknown>;
}

export interface ToolsRequest extends Omit<TextRequest, 'onPartial'> {
  tools: ToolDefinition[];
}

export interface ToolCall {
  name: string;
  /** O que o modelo escreveu: quem chama valida. */
  arguments: unknown;
}

/** Strategy: cada provedor de LLM é uma implementação deste contrato. */
export abstract class LanguageModel {
  /** Devolve o JSON gerado; rejeita com LanguageModelError. */
  abstract generate(request: LanguageModelRequest): Promise<unknown>;

  /**
   * Function calling: devolve as tools que o modelo chamou, ou uma lista vazia.
   * O texto que ele escreve junto é ignorado; rejeita com LanguageModelError.
   */
  abstract callTools(request: ToolsRequest): Promise<ToolCall[]>;

  /** Raciocina e devolve só o texto final; rejeita com LanguageModelError. */
  abstract write(request: TextRequest): Promise<string>;
}
