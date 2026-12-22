import http, { type IncomingMessage } from 'node:http';
import https from 'node:https';
import { text } from 'node:stream/consumers';
import { Injectable } from '@nestjs/common';
import {
  LanguageModel,
  LanguageModelError,
  LanguageModelRequest,
} from '@/domain/application/language-model/language-model';
import { EnvService } from '../env/env.service';

@Injectable()
export class OllamaLanguageModel implements LanguageModel {
  constructor(private envService: EnvService) {}

  async generate({
    system,
    user,
    schema,
    signal,
  }: LanguageModelRequest): Promise<unknown> {
    const content = await this.chat(
      {
        model: this.envService.get('LLM_MODEL'),
        stream: false,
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
    );

    try {
      return JSON.parse(content);
    } catch {
      throw new LanguageModelError('invalidJson');
    }
  }

  private async chat(body: object, signal: AbortSignal): Promise<string> {
    try {
      const response = await this.post(body, signal);
      const content = await text(response);

      if (response.statusCode !== 200) {
        throw new LanguageModelError('unavailable');
      }

      return String(JSON.parse(content).message?.content);
    } catch (error) {
      if (error instanceof LanguageModelError) {
        throw error;
      }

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
