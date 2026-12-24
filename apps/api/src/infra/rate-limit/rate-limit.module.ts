import { ExecutionContext, Module, OnModuleInit } from '@nestjs/common';
import { APP_GUARD, HttpAdapterHost, Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import {
  normalizeIp,
  ThrottlerModule,
  type ThrottlerOptions,
} from '@nestjs/throttler';
import { IS_PUBLIC_KEY } from '../auth/public';
import { EnvService } from '../env/env.service';
import { LIMIT_BY_EMAIL_KEY } from './limit-by-email';
import { LIMIT_BY_USER_KEY } from './limit-by-user';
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
      {
        name: 'user',
        ttl: WINDOW_IN_MS,
        blockDuration: NO_EXTRA_BLOCK,
        limit: 10,
        skipIf: without(LIMIT_BY_USER_KEY),
        // O guard do JWT roda antes deste e já preencheu o usuário.
        getTracker: (req) => req.user.id.toString(),
        generateKey,
      },
    ]),
  ],
  providers: [{ provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class RateLimitModule implements OnModuleInit {
  constructor(
    private adapterHost: HttpAdapterHost,
    private envService: EnvService,
  ) {}

  // Sem isto, todos os clientes atrás do nginx teriam o IP dele.
  onModuleInit() {
    const express: Pick<NestExpressApplication, 'set'> =
      this.adapterHost.httpAdapter.getInstance();

    express.set('trust proxy', this.envService.get('TRUST_PROXY_HOPS'));
  }
}
