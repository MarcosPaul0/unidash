import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { Test } from '@nestjs/testing';
import { LanguageModel } from '@/domain/application/language-model/language-model';
import { EnvService } from '../env/env.service';
import { LanguageModelModule } from './language-model.module';

describe('Language model strategy', () => {
  let server: Server;
  let baseUrl: string;
  let received: { url?: string; body: Record<string, unknown> }[];
  let respond: { status: number; body: string };

  beforeEach(async () => {
    received = [];
    respond = {
      status: 200,
      body: JSON.stringify({ message: { content: '{"tema":"tcc"}' } }),
    };
    server = createServer((request, response) => {
      let body = '';
      request.on('data', (chunk) => (body += chunk));
      request.on('end', () => {
        received.push({ url: request.url, body: JSON.parse(body) });
        response.writeHead(respond.status).end(respond.body);
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  async function modelWith(env: Record<string, string>) {
    const moduleRef = await Test.createTestingModule({
      imports: [LanguageModelModule],
    })
      .overrideProvider(EnvService)
      .useValue({ get: (key: string) => env[key] })
      .compile();

    return moduleRef.get(LanguageModel);
  }

  const ask = (model: LanguageModel) =>
    model.generate({
      system: 'sistema',
      user: 'pergunta',
      schema: { type: 'object' },
      signal: AbortSignal.timeout(5000),
    });

  it('ASST-16 sends the question to the configured address and model', async () => {
    const model = await modelWith({
      LLM_PROVIDER: 'ollama',
      LLM_BASE_URL: baseUrl,
      LLM_MODEL: 'outro-modelo:1b',
    });

    expect(await ask(model)).toEqual({ tema: 'tcc' });
    expect(received).toHaveLength(1);
    expect(received[0].url).toBe('/api/chat');
    expect(received[0].body).toMatchObject({
      model: 'outro-modelo:1b',
      stream: false,
      think: false,
      format: { type: 'object' },
      messages: [
        { role: 'system', content: 'sistema' },
        { role: 'user', content: 'pergunta' },
      ],
    });
  });

  const ollama = () =>
    modelWith({
      LLM_PROVIDER: 'ollama',
      LLM_BASE_URL: baseUrl,
      LLM_MODEL: 'modelo',
    });

  it('ASST-11 reports a model that was not downloaded as unavailable', async () => {
    respond = { status: 404, body: '{"error":"model \'modelo\' not found"}' };

    await expect(ask(await ollama())).rejects.toMatchObject({
      reason: 'unavailable',
    });
  });

  it('ASST-11 reports an Ollama that is off as unavailable', async () => {
    const model = await ollama();
    await new Promise((resolve) => server.close(resolve));

    await expect(ask(model)).rejects.toMatchObject({ reason: 'unavailable' });
  });

  it('ASST-11 reports a content that is not JSON', async () => {
    respond.body = JSON.stringify({ message: { content: '```json' } });

    await expect(ask(await ollama())).rejects.toMatchObject({
      reason: 'invalidJson',
    });
  });

  it('ASST-11 stops waiting when the signal aborts', async () => {
    server.removeAllListeners('request');
    const model = await ollama();

    await expect(
      model.generate({
        system: '',
        user: '',
        schema: {},
        signal: AbortSignal.timeout(50),
      }),
    ).rejects.toMatchObject({ reason: 'timeout' });
  });
});
