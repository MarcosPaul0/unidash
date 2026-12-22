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
      const response = await fetch(
        new URL('/api/chat', this.envService.get('LLM_BASE_URL')),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal,
        },
      );

      if (!response.ok) {
        throw new LanguageModelError('unavailable');
      }

      const { message } = await response.json();

      return String(message?.content);
    } catch (error) {
      if (error instanceof LanguageModelError) {
        throw error;
      }

      throw new LanguageModelError(signal.aborted ? 'timeout' : 'unavailable');
    }
  }
}
