import { AppModule } from '@/infra/app.module';
import { DatabaseModule } from '@/infra/database/database.module';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { UserFactory } from 'test/factories/make-user';

const IP_LIMIT = 300;
const EMAIL_LIMIT = 10;

describe('Rate Limit (E2E)', () => {
  let app: INestApplication;
  let userFactory: UserFactory;
  let jwt: JwtService;

  // Cada teste começa com os contadores zerados.
  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
      providers: [UserFactory],
    }).compile();

    app = moduleRef.createNestApplication();
    userFactory = moduleRef.get(UserFactory);
    jwt = moduleRef.get(JwtService);
    app.use(cookieParser());
    await app.listen(0);
  });

  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
  });

  const server = () => request(app.getHttpServer());
  const states = () => server().get('/states');
  const post = (path: string, email: string) =>
    server().post(path).send({ email, password: 'wrong' });

  async function statusesOf(total: number, send: () => request.Test) {
    const statuses: number[] = [];
    for (let sent = 0; sent < total; sent += 20) {
      const batch = Array.from({ length: Math.min(20, total - sent) }, send);
      statuses.push(...(await Promise.all(batch)).map((r) => r.statusCode));
    }
    return statuses;
  }

  test('FIX-09 refuses request 301 of an IP with 429 and Retry-After, summing the public endpoints', async () => {
    expect(new Set(await statusesOf(IP_LIMIT - 1, states))).toEqual(
      new Set([200]),
    );
    expect((await server().get('/courses-for-guest')).statusCode).toBe(200);

    const refused = await server().get('/cities');

    expect(refused.statusCode).toBe(429);
    expect(Number(refused.get('Retry-After'))).toBeGreaterThan(0);
    expect(Number(refused.get('Retry-After'))).toBeLessThanOrEqual(60);
  });

  test('FIX-09 does not count or limit authenticated endpoints', async () => {
    const user = await userFactory.makePrismaUser();
    const accessToken = jwt.sign({ sub: user.id.toString(), userRole: 'admin' });
    await statusesOf(IP_LIMIT + 1, states);
    expect((await states()).statusCode).toBe(429);

    const response = await server()
      .get('/courses')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.statusCode).not.toBe(429);
  });

  test('FIX-12 ignores X-Forwarded-For when no proxy is trusted', async () => {
    await statusesOf(IP_LIMIT, states);

    const forged = await states().set('X-Forwarded-For', '203.0.113.9');

    expect(forged.statusCode).toBe(429);
  });

  test.each([
    ['/sessions', 401],
    ['/forgot-password', 404],
    ['/resend-confirmation-email', 400],
  ])(
    'FIX-10 refuses attempt 11 of an IP + e-mail at %s and accepts another e-mail',
    async (path, acceptedStatus) => {
      const attempts = await statusesOf(EMAIL_LIMIT, () =>
        post(path, 'ana@example.com'),
      );
      expect(attempts).toEqual(Array(EMAIL_LIMIT).fill(acceptedStatus));

      const refused = await post(path, 'ANA@example.com');
      expect(refused.statusCode).toBe(429);
      expect(Number(refused.get('Retry-After'))).toBeGreaterThan(0);
      expect(Number(refused.get('Retry-After'))).toBeLessThanOrEqual(60);

      const other = await post(path, 'bia@example.com');
      expect(other.statusCode).toBe(acceptedStatus);
    },
  );

  test('FIX-11 accepts the client again once the 60 seconds end, even if it kept trying', async () => {
    const start = Date.now();
    vi.useFakeTimers({ toFake: ['Date'], now: start });
    await statusesOf(IP_LIMIT, states);

    vi.setSystemTime(start + 59_000);
    expect((await states()).statusCode).toBe(429);

    vi.setSystemTime(start + 60_001);
    expect((await states()).statusCode).toBe(200);
  });

  test('FIX-13 keeps renewing sessions from an IP that is over the limit', async () => {
    const user = await userFactory.makePrismaUser();
    const refreshToken = jwt.sign(
      { sub: user.id.toString(), userRole: user.role },
      { expiresIn: '1h' },
    );
    await statusesOf(IP_LIMIT + 1, states);
    expect((await states()).statusCode).toBe(429);

    const renewed = await server()
      .patch('/token/refresh')
      .set('Cookie', [`unidash_refreshToken=${refreshToken}`]);

    expect(renewed.statusCode).toBe(200);
    expect(renewed.body.accessToken).toEqual(expect.any(String));
  });

  test('FIX-13 does not count renewals against the limit of the IP', async () => {
    const renewals = await statusesOf(IP_LIMIT + 1, () =>
      server().patch('/token/refresh'),
    );

    expect(renewals).not.toContain(429);
    expect((await states()).statusCode).toBe(200);
  });
});
