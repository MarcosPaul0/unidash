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

  describe('calling tools', () => {
    const tool = {
      name: 'get_works',
      description: 'Works.',
      parameters: { type: 'object', properties: {} },
    };
    const callTools = async () =>
      (await ollama()).callTools({
        system: 'sistema',
        user: 'pergunta',
        tools: [tool],
        signal: AbortSignal.timeout(5000),
      });

    it('FCAL-01 sends the tools in their own field and returns the calls', async () => {
      const call = { name: 'get_works', arguments: { yearFrom: 2024 } };
      respond.body = JSON.stringify({
        message: { content: '', tool_calls: [{ id: 'call_1', function: call }] },
        done: true,
        done_reason: 'stop',
      });

      expect(await callTools()).toEqual([call]);
      expect(received).toHaveLength(1);
      expect(received[0].url).toBe('/api/chat');
      expect(received[0].body).toMatchObject({
        stream: false,
        think: false,
        options: { temperature: 0, num_ctx: 8192 },
        tools: [{ type: 'function', function: tool }],
        messages: [
          { role: 'system', content: 'sistema' },
          { role: 'user', content: 'pergunta' },
        ],
      });
      expect(received[0].body).not.toHaveProperty('format');
    });

    it('FCAL-07 discards the text of a model that called no tool', async () => {
      respond.body = JSON.stringify({
        message: { content: 'Para responder, eu preciso saber o curso.' },
        done: true,
        done_reason: 'stop',
      });

      expect(await callTools()).toEqual([]);
      expect(received).toHaveLength(1);
    });
  });

  it.each([
    ['without a call', undefined],
    [
      'after a call',
      [{ function: { name: 'get_works', arguments: { yearFrom: 2024 } } }],
    ],
  ])('FCAL-11 fails when the choice was cut %s', async (_, tool_calls) => {
    respond.body = JSON.stringify({
      message: { content: 'Para responder', tool_calls },
      done: true,
      done_reason: 'length',
    });

    await expect(
      (await ollama()).callTools({
        system: '',
        user: '',
        tools: [],
        signal: AbortSignal.timeout(5000),
      }),
    ).rejects.toMatchObject({ reason: 'invalidJson' });
  });

  describe('writing', () => {
    const write = async () =>
      (await ollama()).write({
        system: 'sistema',
        user: 'pergunta',
        signal: AbortSignal.timeout(5000),
      });

    it('ATOL-21 reasons with 8192 tokens and returns only the final text', async () => {
      respond.body = JSON.stringify({
        message: { content: 'Houve 16 defesas.', thinking: 'Let me see...' },
        done: true,
        done_reason: 'stop',
      });

      expect(await write()).toBe('Houve 16 defesas.');
      expect(received[0].body).toMatchObject({
        think: true,
        options: { num_ctx: 8192 },
      });
      expect(received[0].body).not.toHaveProperty('format');
    });

    it('ATOL-21 keeps the same context to choose the tools, so the model is not reloaded', async () => {
      await ask(await ollama());

      expect(received[0].body).toMatchObject({ options: { num_ctx: 8192 } });
    });

    it('ATOL-19 fails when the text was cut by the token limit', async () => {
      respond.body = JSON.stringify({
        message: { content: 'Houve 1' },
        done: true,
        done_reason: 'length',
      });

      await expect(write()).rejects.toMatchObject({ reason: 'invalidJson' });
    });
  });

  describe('streaming', () => {
    const line = (content: string, done = false) =>
      `${JSON.stringify({ message: { content }, done })}\n`;

    /** O servidor envia os pedaços um a um e, se pedido, corta a conexão. */
    const stream = (chunks: (string | Buffer)[], { cut = false } = {}) => {
      server.removeAllListeners('request');
      server.on('request', async (request, response) => {
        let body = '';
        for await (const chunk of request) body += chunk;
        received.push({ url: request.url, body: JSON.parse(body) });

        for (const chunk of chunks) {
          response.write(chunk);
          await new Promise((resolve) => setTimeout(resolve, 5));
        }

        if (cut) response.destroy();
        else response.end();
      });
    };

    const generate = async (
      onPartial: (content: string) => void,
      signal = AbortSignal.timeout(5000),
    ) =>
      (await ollama()).generate({ system: '', user: '', schema: {}, signal, onPartial });

    it('ASTR-06 reports what was written so far, even split inside a character', async () => {
      const bytes = Buffer.from(line('{"t":"há') + line(' fim"}') + line('', true));
      const middleOfAccent = bytes.indexOf(Buffer.from('á')) + 1;
      stream([bytes.subarray(0, middleOfAccent), bytes.subarray(middleOfAccent)]);
      const partials: string[] = [];

      const output = await generate((content) => partials.push(content));

      expect(output).toEqual({ t: 'há fim' });
      expect(partials).toEqual(['{"t":"há', '{"t":"há fim"}', '{"t":"há fim"}']);
      expect(received[0].body.stream).toBe(true);
    });

    it.each([
      ['an error line', [line('{"t"'), '{"error":"out of memory"}\n'], {}],
      ['an early end', [line('{"t":1}')], {}],
      ['a lost connection', [line('{"t":1}')], { cut: true }],
    ])('ASTR-08 reports %s in the middle as unavailable', async (_, chunks, options) => {
      stream(chunks, options);

      await expect(generate(() => {})).rejects.toMatchObject({
        reason: 'unavailable',
      });
    });

    it('ASTR-08 reports the time limit in the middle of the text', async () => {
      server.removeAllListeners('request');
      server.on('request', (_, response) => void response.write(line('{"t"')));
      const partials: string[] = [];

      await expect(
        generate((content) => partials.push(content), AbortSignal.timeout(100)),
      ).rejects.toMatchObject({ reason: 'timeout' });
      expect(partials).toEqual(['{"t"']);
    });

    it('ASTR-08 rejects with the original error when the listener fails', async () => {
      stream([line('{"t":1}'), line('', true)]);
      const failure = new Error('ouvinte');

      await expect(
        generate(() => {
          throw failure;
        }),
      ).rejects.toBe(failure);
    });
  });
});
