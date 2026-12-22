import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Logger,
  NotFoundException,
  Param,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  askCourseAssistantDtoSchema,
  type AskCourseAssistantDto,
} from '@repo/shared';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { AssistantUnavailableError } from '@/domain/application/use-cases/errors/assistant-unavailable-error';
import { LimitByUser } from '@/infra/rate-limit/limit-by-user';
import { ZodValidationPipe } from '../../pipes/zod-validation-pipe';

@Controller('/course-assistant/:courseId/questions')
export class AskCourseAssistantController {
  private readonly logger = new Logger(AskCourseAssistantController.name);

  constructor(private askCourseAssistant: AskCourseAssistantUseCase) {}

  @Post()
  @HttpCode(200)
  @LimitByUser()
  async handle(
    @Param('courseId', new ZodValidationPipe(z.uuid())) courseId: string,
    @Body(new ZodValidationPipe(askCourseAssistantDtoSchema))
    { question }: AskCourseAssistantDto,
  ) {
    const result = await this.askCourseAssistant.execute({
      courseId,
      question,
    });

    if (result.isLeft()) {
      const error = result.value;

      // Só o código do motivo: pergunta e resposta não vão para o log.
      if (error instanceof AssistantUnavailableError) {
        this.logger.warn(`Modelo indisponível: ${error.reason}`);
        throw new ServiceUnavailableException(error.message);
      }

      switch (error.constructor) {
        case ResourceNotFoundError:
          throw new NotFoundException(error.message);
        default:
          throw new BadRequestException(error.message);
      }
    }

    const { answer, writingFailure } = result.value;

    if (writingFailure) {
      this.logger.warn(`Resposta sem o texto do modelo: ${writingFailure}`);
    }

    return answer;
  }
}
