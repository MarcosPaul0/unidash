import {
  BadRequestException,
  Body,
  Controller,
  Logger,
  NotFoundException,
  Param,
  Post,
  Res,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  askCourseAssistantDtoSchema,
  type AskCourseAssistantDto,
  type CourseAssistantEvent,
} from '@repo/shared';
import type { Response } from 'express';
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
  @LimitByUser()
  async handle(
    @Param('courseId', new ZodValidationPipe(z.uuid())) courseId: string,
    @Body(new ZodValidationPipe(askCourseAssistantDtoSchema))
    { question }: AskCourseAssistantDto,
    @Res() response: Response,
  ) {
    // Quem saiu da página não espera mais: o modelo para de trabalhar.
    const client = new AbortController();
    response.on('close', () => client.abort());

    // Pode ter saído durante a autenticação, antes deste ouvinte existir.
    if (response.destroyed) {
      return;
    }

    // O 200 só sai no primeiro evento: antes dele, um erro ainda tem o próprio status.
    const send = (event: CourseAssistantEvent) => {
      if (!response.headersSent) {
        response.writeHead(200, {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          'Cache-Control': 'no-store',
        });
      }

      response.write(`${JSON.stringify(event)}\n`);
    };

    const result = await this.askCourseAssistant.execute({
      courseId,
      question,
      signal: client.signal,
      onProgress: send,
    });

    if (client.signal.aborted) {
      return;
    }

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

    send({ type: 'answer', answer });
    response.end();
  }
}
