import { UseCaseError } from '@/core/errors/use-case-error';
import type { LanguageModelFailure } from '../../language-model/language-model';

export class AssistantUnavailableError extends Error implements UseCaseError {
  constructor(readonly reason: LanguageModelFailure) {
    super(
      'O assistente está indisponível no momento. Tente novamente em instantes.',
    );
  }
}
