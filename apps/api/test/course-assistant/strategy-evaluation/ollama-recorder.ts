import http, {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';

/** Uma chamada ao Ollama. Sem resposta legível, só o tempo total tem valor. */
export interface RecordedCall {
  /** A primeira chamada escolhe as tools; as outras escrevem o texto. */
  kind: 'selection' | 'writing';
  wallMs: number;
  status: number | null;
  doneReason: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  loadMs: number | null;
  promptMs: number | null;
  outputMs: number | null;
  message: unknown;
}

interface OllamaAnswer {
  message?: unknown;
  done_reason?: string;
  load_duration?: number;
  prompt_eval_count?: number;
  prompt_eval_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}

/** Fica entre a API e o Ollama e anota tokens e tempos, sem mudar nada. */
export class OllamaRecorder {
  private server: Server | null = null;
  private calls: RecordedCall[] = [];
  private pending = new Set<Promise<void>>();

  /** Devolve o endereço que a API deve usar no lugar do Ollama. */
  async start(target: string): Promise<string> {
    const server = createServer((request, response) => {
      const call = this.forward(target, request, response).finally(() =>
        this.pending.delete(call),
      );
      this.pending.add(call);
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    this.server = server;

    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }

  /** As chamadas desde a última vez, depois de a que está em andamento fechar. */
  async take(): Promise<RecordedCall[]> {
    await Promise.all(this.pending);

    return this.calls.splice(0);
  }

  async stop() {
    const { server } = this;
    this.server = null;
    server?.closeAllConnections();
    await new Promise<void>((resolve) =>
      server ? server.close(() => resolve()) : resolve(),
    );
  }

  private async forward(
    target: string,
    request: IncomingMessage,
    response: ServerResponse,
  ) {
    const start = performance.now();
    const giveUp = new AbortController();
    response.on('close', () => giveUp.abort());
    let status: number | null = null;
    let body: string | null = null;

    try {
      const answer = await send(
        new URL(request.url!, target),
        await textOf(request),
        giveUp.signal,
      );
      body = await textOf(answer);
      status = answer.statusCode!;
    } catch {
      // Sem resposta do Ollama, ou quem perguntou desistiu.
    }

    this.calls.push({
      kind: this.calls.length === 0 ? 'selection' : 'writing',
      wallMs: performance.now() - start,
      status,
      ...metricsOf(body),
    });
    response.writeHead(status ?? 502).end(body ?? '');
  }
}

function send(url: URL, body: string, signal: AbortSignal) {
  return new Promise<IncomingMessage>((resolve, reject) => {
    http
      .request(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
        },
        resolve,
      )
      .on('error', reject)
      .end(body);
  });
}

async function textOf(message: IncomingMessage) {
  const chunks: Buffer[] = [];

  for await (const chunk of message) {
    chunks.push(chunk as Buffer);
  }

  return Buffer.concat(chunks).toString('utf8');
}

function metricsOf(body: string | null) {
  const answer = readAnswer(body);
  const inMs = (nanoseconds?: number) =>
    nanoseconds === undefined ? null : nanoseconds / 1e6;

  return {
    doneReason: answer.done_reason ?? null,
    inputTokens: answer.prompt_eval_count ?? null,
    outputTokens: answer.eval_count ?? null,
    loadMs: inMs(answer.load_duration),
    promptMs: inMs(answer.prompt_eval_duration),
    outputMs: inMs(answer.eval_duration),
    message: answer.message ?? null,
  };
}

function readAnswer(body: string | null): OllamaAnswer {
  try {
    return (JSON.parse(body ?? '{}') ?? {}) as OllamaAnswer;
  } catch {
    return {};
  }
}
