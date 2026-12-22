import { AppModule } from '@/infra/app.module';
import { DatabaseModule } from '@/infra/database/database.module';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

// O ConfigModule lê o ambiente quando o AppModule é importado.
vi.hoisted(() => {
  process.env.TRUST_PROXY_HOPS = '1';
});

describe('Rate Limit behind a proxy (E2E)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0);
  });

  afterAll(() => app.close());

  const statesFrom = (forwardedFor: string) =>
    request(app.getHttpServer())
      .get('/states')
      .set('X-Forwarded-For', forwardedFor);

  test('FIX-12 counts each client by its own IP when they share the proxy', async () => {
    for (let sent = 0; sent < 300; sent += 20) {
      await Promise.all(
        Array.from({ length: 20 }, () => statesFrom('203.0.113.1')),
      );
    }

    expect((await statesFrom('203.0.113.1')).statusCode).toBe(429);
    expect((await statesFrom('203.0.113.2')).statusCode).toBe(200);
    // Só o IP acrescentado pelo proxy confiável conta.
    expect((await statesFrom('203.0.113.3, 203.0.113.1')).statusCode).toBe(429);
  });
});
