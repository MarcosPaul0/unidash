import { setTimeout as sleep } from 'node:timers/promises';

const UNLOAD_LIMIT_IN_MS = 30_000;

interface OllamaModel {
  model: string;
  digest?: string;
  size_vram?: number;
}

/** Fala direto com o Ollama, fora do que é medido. */
export class OllamaControl {
  constructor(
    private url: string,
    private model: string,
  ) {}

  /** Limpa o cache dos prompts. Devolve quanto do modelo ficou na GPU. */
  async reset(): Promise<number> {
    await this.request('/api/chat', { messages: [], keep_alive: 0 });
    const limit = Date.now() + UNLOAD_LIMIT_IN_MS;

    while (await this.loaded()) {
      if (Date.now() > limit) {
        throw new Error('O Ollama não descarregou o modelo.');
      }

      await sleep(100);
    }

    await this.request('/api/chat', {
      messages: [],
      keep_alive: '30m',
      options: { num_ctx: 8192 },
    });

    return (await this.loaded())?.size_vram ?? 0;
  }

  async describe() {
    const { version } = (await this.request('/api/version')) as {
      version: string;
    };
    const installed = await this.find('/api/tags');

    if (!installed?.digest) {
      throw new Error(`O modelo ${this.model} não está no Ollama.`);
    }

    return { ollamaVersion: version, modelDigest: installed.digest };
  }

  async isUp() {
    return this.request('/api/version').then(
      () => true,
      () => false,
    );
  }

  private loaded() {
    return this.find('/api/ps');
  }

  private async find(path: string) {
    const { models } = (await this.request(path)) as { models: OllamaModel[] };

    return models.find(({ model }) => model === this.model);
  }

  private async request(path: string, body?: object): Promise<unknown> {
    const response = await fetch(new URL(path, this.url), {
      method: body ? 'POST' : 'GET',
      body: body && JSON.stringify({ model: this.model, stream: false, ...body }),
    });

    if (!response.ok) {
      throw new Error(`Ollama: ${response.status} em ${path}`);
    }

    return response.json();
  }
}
