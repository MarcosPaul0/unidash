import http, { type IncomingMessage } from 'node:http';
import https from 'node:https';
import { Injectable } from '@nestjs/common';
import {
  LanguageModel,
  LanguageModelError,
  LanguageModelRequest,
  TextRequest,
  ToolCall,
  ToolsRequest,
} from '@/domain/application/language-model/language-model';
import { EnvService } from '../env/env.service';

/** Cabe os dados consultados, as regras, o raciocínio e a resposta. */
const CONTEXT_TOKENS = 8192;

interface OllamaLine {
  message?: { content?: string; tool_calls?: { function: ToolCall }[] };
  done?: boolean;
  done_reason?: string;
  error?: string;
}

@Injectable()
export class OllamaLanguageModel implements LanguageModel {
  constructor(private envService: EnvService) {}

  async generate({
    schema,
    ...request
  }: LanguageModelRequest): Promise<unknown> {
    const { content } = await this.complete(request, 300, {
      think: false,
      format: schema,
    });

    try {
      return JSON.parse(content);
    } catch {
      throw new LanguageModelError('invalidJson');
    }
  }

  async callTools({ tools, ...request }: ToolsRequest): Promise<ToolCall[]> {
    // Com raciocínio, o gemma4 quase nunca chama as tools.
    const { toolCalls, isCut } = await this.complete(request, 300, {
      think: false,
      tools: tools.map((tool) => ({ type: 'function', function: tool })),
    });

    // Cortada, a escolha pode estar incompleta, mesmo sem chamada nenhuma.
    if (isCut) {
      throw new LanguageModelError('invalidJson');
    }

    return toolCalls;
  }

  async write(request: TextRequest): Promise<string> {
    const { content, isCut } = await this.complete(request, 2000, {
      think: true,
    });

    if (isCut) {
      throw new LanguageModelError('invalidJson');
    }

    return content;
  }

  private async complete(
    { system, user, signal, onPartial }: TextRequest,
    maxTokens: number,
    mode: { think: boolean; format?: object; tools?: object[] },
  ) {
    let content = '';
    let isCut = false;
    const toolCalls: ToolCall[] = [];

    for await (const { message, done_reason } of this.chat(
      {
        model: this.envService.get('LLM_MODEL'),
        stream: onPartial !== undefined,
        ...mode,
        keep_alive: '30m',
        options: {
          temperature: 0,
          num_ctx: CONTEXT_TOKENS,
          num_predict: maxTokens,
        },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      },
      signal,
    )) {
      // O raciocínio vem em message.thinking e não sai daqui.
      content += message?.content ?? '';
      toolCalls.push(
        ...(message?.tool_calls ?? []).map((call) => call.function),
      );
      isCut = done_reason === 'length';
      onPartial?.(content);
    }

    return { content, isCut, toolCalls };
  }

  /** Os pedaços do texto do modelo. Só falhas do Ollama viram LanguageModelError. */
  private async *chat(
    body: object,
    signal: AbortSignal,
  ): AsyncGenerator<OllamaLine> {
    let isDone = false;

    try {
      const response = await this.post(body, signal);

      if (response.statusCode !== 200) {
        response.resume();
        throw new Error(`Ollama: ${response.statusCode}`);
      }

      for await (const line of linesOf(response)) {
        const piece = JSON.parse(line) as OllamaLine;

        if (piece.error !== undefined) {
          throw new Error('Ollama: erro no meio da resposta');
        }

        isDone = piece.done !== false;
        yield piece;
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
