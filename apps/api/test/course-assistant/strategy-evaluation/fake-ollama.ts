import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

interface ChatRequest {
  model: string;
  messages: { role: string; content: string }[];
  keep_alive?: string | number;
  options?: Record<string, number>;
  tools?: unknown[];
  format?: unknown;
}

/** Tempos em nanossegundos, como o Ollama devolve. */
export const METRICS = {
  done: true,
  done_reason: 'stop',
  load_duration: 900_000_000,
  prompt_eval_count: 1615,
  prompt_eval_duration: 6_400_000_000,
  eval_count: 20,
  eval_duration: 1_500_000_000,
};

/** Um Ollama de mentira, que anota na ordem o que recebeu. */
export async function startFakeOllama() {
  const state = {
    events: [] as string[],
    chats: [] as ChatRequest[],
    isLoaded: true,
    sizeVram: 1_400,
    /** null deixa a pergunta sem resposta, até alguém desistir. */
    answer: (() => ({ content: '{"calls":[]}' })) as (
      request: ChatRequest,
    ) => object | null,
  };

  const server = createServer((request, response) => {
    let text = '';
    const reply = (body: object) => response.end(JSON.stringify(body));

    request.on('data', (chunk) => (text += chunk));
    request.on('end', () => {
      if (request.url === '/api/version') {
        return reply({ version: '0.30.8' });
      }

      if (request.url === '/api/tags') {
        return reply({ models: [{ model: 'gemma', digest: 'abc123' }] });
      }

      if (request.url === '/api/ps') {
        return reply({
          models: state.isLoaded
            ? [{ model: 'gemma', size_vram: state.sizeVram }]
            : [],
        });
      }

      const chat = JSON.parse(text) as ChatRequest;

      if (chat.messages.length === 0) {
        state.isLoaded = chat.keep_alive !== 0;
        state.events.push(state.isLoaded ? 'load' : 'unload');

        return reply({ done: true });
      }

      state.events.push('chat');
      state.chats.push(chat);
      const message = state.answer(chat);

      return message && reply({ message, ...METRICS });
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  return {
    state,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    stop: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
