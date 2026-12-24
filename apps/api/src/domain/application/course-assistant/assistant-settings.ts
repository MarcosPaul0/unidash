/** Configuração do assistente, fornecida pela infra. */
export abstract class AssistantSettings {
  /** Prazo da pergunta inteira: identificar o tema e escrever o texto. */
  abstract readonly timeLimitInMs: number;
}
