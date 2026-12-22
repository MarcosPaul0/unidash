import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import {
  askCourseAssistantDtoSchema,
  type AskCourseAssistantDto,
} from '@repo/shared';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { ZodValidationPipe } from '../../pipes/zod-validation-pipe';

@Controller('/course-assistant/:courseId/questions')
export class AskCourseAssistantController {
  constructor(private askCourseAssistant: AskCourseAssistantUseCase) {}

  @Post()
  @HttpCode(200)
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

      switch (error.constructor) {
        case ResourceNotFoundError:
          throw new NotFoundException(error.message);
        default:
          throw new BadRequestException(error.message);
      }
    }

    return result.value.answer;
  }
}
