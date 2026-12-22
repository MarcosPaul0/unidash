import http, { type IncomingMessage } from 'node:http';
import https from 'node:https';
import { Injectable } from '@nestjs/common';
import {
  LanguageModel,
  LanguageModelError,
  LanguageModelRequest,
} from '@/domain/application/language-model/language-model';
import { EnvService } from '../env/env.service';

interface OllamaLine {
  message?: { content?: string };
  done?: boolean;
  error?: string;
}

@Injectable()
export class OllamaLanguageModel implements LanguageModel {
  constructor(private envService: EnvService) {}

  async generate({
    system,
    user,
    schema,
    signal,
    onPartial,
  }: LanguageModelRequest): Promise<unknown> {
    let content = '';

    for await (const piece of this.chat(
      {
        model: this.envService.get('LLM_MODEL'),
        stream: onPartial !== undefined,
        think: false,
        format: schema,
        keep_alive: '30m',
        options: { temperature: 0, num_ctx: 4096, num_predict: 300 },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      },
      signal,
    )) {
      content += piece;
      onPartial?.(content);
    }

    try {
      return JSON.parse(content);
    } catch {
      throw new LanguageModelError('invalidJson');
    }
  }

  /** Os pedaços do texto do modelo. Só falhas do Ollama viram LanguageModelError. */
  private async *chat(
    body: object,
    signal: AbortSignal,
  ): AsyncGenerator<string> {
    let isDone = false;

    try {
      const response = await this.post(body, signal);

      if (response.statusCode !== 200) {
        response.resume();
        throw new Error(`Ollama: ${response.statusCode}`);
      }

      for await (const line of linesOf(response)) {
        const { message, done, error } = JSON.parse(line) as OllamaLine;

        if (error !== undefined) {
          throw new Error('Ollama: erro no meio da resposta');
        }

        isDone = done !== false;
        yield message?.content ?? '';
      }

      if (!isDone) {
        throw new Error('Ollama: resposta interrompida');
      }
    } catch {
      throw new LanguageModelError(signal.aborted ? 'timeout' : 'unavailable');
    }
  }

  /** node:http porque o fetch do Node desiste sozinho depois de 300 s. */
  private post(body: object, signal: AbortSignal): Promise<IncomingMessage> {
    const url = new URL('/api/chat', this.envService.get('LLM_BASE_URL'));
    const { request } = url.protocol === 'https:' ? https : http;

    return new Promise((resolve, reject) => {
      request(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
        },
        resolve,
      )
        .on('error', reject)
        .end(JSON.stringify(body));
    });
  }
}

/** Uma linha JSON por pedaço; sem streaming, uma linha só. */
async function* linesOf(response: IncomingMessage): AsyncGenerator<string> {
  let pending = '';
  response.setEncoding('utf8');

  for await (const chunk of response) {
    const lines = (pending + chunk).split('\n');
    pending = lines.pop()!;
    yield* lines;
  }

  if (pending) {
    yield pending;
  }
}
