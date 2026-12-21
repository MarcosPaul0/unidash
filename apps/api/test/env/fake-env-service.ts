import { ConfigService } from '@nestjs/config';
import { Env } from '@/infra/env/env';
import { EnvService } from '@/infra/env/env.service';

export function makeFakeEnvService(values: Partial<Env> = {}): EnvService {
  const configService = {
    get: (key: keyof Env) => values[key],
  } as unknown as ConfigService<Env, true>;

  return new EnvService(configService);
}
