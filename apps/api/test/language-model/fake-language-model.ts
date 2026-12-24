import {
  LanguageModel,
  LanguageModelRequest,
  TextRequest,
  ToolCall,
  ToolsRequest,
} from '@/domain/application/language-model/language-model';

type Reply = unknown | ((request: LanguageModelRequest) => unknown);

/** Resposta escrita aos poucos, um caractere por vez, como um modelo com streaming. */
export function writtenSlowly(answer: { texto: string; fatos: string[] }) {
  return ({ onPartial }: LanguageModelRequest) => {
    const content = JSON.stringify({ fatos: answer.fatos, texto: answer.texto });

    for (let end = 1; end <= content.length; end++) {
      onPartial?.(content.slice(0, end));
    }

    return JSON.parse(content) as unknown;
  };
}

/** Devolve as respostas na ordem em que foram enfileiradas. */
export class FakeLanguageModel implements LanguageModel {
  public requests: LanguageModelRequest[] = [];
  public writings: TextRequest[] = [];
  public toolRequests: ToolsRequest[] = [];
  private replies: Reply[] = [];

  reply(...replies: Reply[]) {
    this.replies.push(...replies);
  }

  async generate(request: LanguageModelRequest): Promise<unknown> {
    this.requests.push(request);

    return this.next(request);
  }

  async callTools(request: ToolsRequest): Promise<ToolCall[]> {
    this.toolRequests.push(request);

    return (await this.next(request)) as ToolCall[];
  }

  async write(request: TextRequest): Promise<string> {
    this.writings.push(request);

    return (await this.next(request)) as string;
  }

  private async next(request: TextRequest): Promise<unknown> {
    if (this.replies.length === 0) {
      throw new Error('FakeLanguageModel: resposta não enfileirada');
    }

    const reply = this.replies.shift();

    if (reply instanceof Error) {
      throw reply;
    }

    return typeof reply === 'function' ? reply(request as LanguageModelRequest) : reply;
  }
}
