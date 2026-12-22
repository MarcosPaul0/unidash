import { Module, Type } from '@nestjs/common';
import { LanguageModel } from '@/domain/application/language-model/language-model';
import type { Env } from '../env/env';
import { EnvModule } from '../env/env.module';
import { EnvService } from '../env/env.service';
import { OllamaLanguageModel } from './ollama-language-model';

/** Provedor novo: um valor em LLM_PROVIDER (env.ts) e uma linha aqui. */
const STRATEGIES: Record<
  Env['LLM_PROVIDER'],
  Type<LanguageModel> & (new (envService: EnvService) => LanguageModel)
> = {
  ollama: OllamaLanguageModel,
};

@Module({
  imports: [EnvModule],
  providers: [
    {
      provide: LanguageModel,
      inject: [EnvService],
      useFactory: (envService: EnvService) =>
        new STRATEGIES[envService.get('LLM_PROVIDER')](envService),
    },
  ],
  exports: [LanguageModel],
})
export class LanguageModelModule {}
