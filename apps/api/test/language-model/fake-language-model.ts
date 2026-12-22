import {
  LanguageModel,
  LanguageModelRequest,
} from '@/domain/application/language-model/language-model';

type Reply = unknown | ((request: LanguageModelRequest) => unknown);

/** Devolve as respostas na ordem em que foram enfileiradas. */
export class FakeLanguageModel implements LanguageModel {
  public requests: LanguageModelRequest[] = [];
  private replies: Reply[] = [];

  reply(...replies: Reply[]) {
    this.replies.push(...replies);
  }

  async generate(request: LanguageModelRequest): Promise<unknown> {
    this.requests.push(request);

    if (this.replies.length === 0) {
      throw new Error('FakeLanguageModel: resposta não enfileirada');
    }

    const reply = this.replies.shift();

    if (reply instanceof Error) {
      throw reply;
    }

    return typeof reply === 'function' ? reply(request) : reply;
  }
}
