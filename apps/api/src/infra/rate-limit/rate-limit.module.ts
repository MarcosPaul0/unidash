import { ExecutionContext, Module } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import {
  normalizeIp,
  ThrottlerModule,
  type ThrottlerOptions,
} from '@nestjs/throttler';
import { IS_PUBLIC_KEY } from '../auth/public';
import { LIMIT_BY_EMAIL_KEY } from './limit-by-email';
import { RateLimitGuard } from './rate-limit.guard';

const WINDOW_IN_MS = 60_000;
// 0: o cliente volta a ser aceito assim que a janela libera, sem punição extra.
const NO_EXTRA_BLOCK = 0;
const reflector = new Reflector();

const without = (metadataKey: string) => (context: ExecutionContext) =>
  !reflector.getAllAndOverride<boolean>(metadataKey, [
    context.getHandler(),
    context.getClass(),
  ]);

// Sem a rota na chave: o limite soma todos os endpoints a que se aplica.
const generateKey: ThrottlerOptions['generateKey'] = (_, tracker, name) =>
  `${name}:${tracker}`;

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'ip',
        ttl: WINDOW_IN_MS,
        blockDuration: NO_EXTRA_BLOCK,
        limit: 300,
        skipIf: without(IS_PUBLIC_KEY),
        getTracker: (req) => normalizeIp(req.ip),
        generateKey,
      },
      {
        name: 'email',
        ttl: WINDOW_IN_MS,
        blockDuration: NO_EXTRA_BLOCK,
        limit: 10,
        skipIf: without(LIMIT_BY_EMAIL_KEY),
        getTracker: (req) =>
          `${normalizeIp(req.ip)}:${String(req.body?.email).toLowerCase()}`,
        generateKey,
      },
    ]),
  ],
  providers: [{ provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class RateLimitModule {}
