import { Injectable } from '@nestjs/common';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AnswerComposer } from '../../assistant-tools/answer-composer';
import { withPrefix } from '../../assistant-tools/answer-prefix';
import type {
  AssistantAnswer,
  AssistantProgress,
} from '../../assistant-tools/assistant-answer';
import { ToolPlanner } from '../../assistant-tools/tool-planner';
import { toConsultedData } from '../../assistant-tools/tool-result';
import { ToolRunner } from '../../assistant-tools/tool-runner';
import { AssistantSettings } from '../../course-assistant/assistant-settings';
import { maskPersonalData } from '../../course-assistant/mask-personal-data';
import { LanguageModelError } from '../../language-model/language-model';
import { CoursesRepository } from '../../repositories/courses-repository';
import { AssistantUnavailableError } from '../errors/assistant-unavailable-error';

export const ASSISTANT_NOTICE =
  'Inferência automática com base nos dados do sistema. Não é avaliação oficial do INEP.';

const INCONCLUSIVE_MESSAGE =
  'Não é possível chegar a uma conclusão com os dados do sistema.';

interface AnswerCourseQuestionUseCaseRequest {
  courseId: string;
  question: string;
  /** Abortado quando quem perguntou desiste. */
  signal?: AbortSignal;
  onProgress?: (progress: AssistantProgress) => void;
}

type AnswerCourseQuestionUseCaseResponse = Either<
  ResourceNotFoundError | AssistantUnavailableError,
  { answer: AssistantAnswer }
>;

@Injectable()
export class AnswerCourseQuestionUseCase {
  constructor(
    private coursesRepository: CoursesRepository,
    private planner: ToolPlanner,
    private runner: ToolRunner,
    private composer: AnswerComposer,
    private settings: AssistantSettings,
  ) {}

  async execute({
    courseId,
    question,
    signal,
    onProgress,
  }: AnswerCourseQuestionUseCaseRequest): Promise<AnswerCourseQuestionUseCaseResponse> {
    const course = await this.coursesRepository.findById(courseId);

    if (!course) {
      return left(new ResourceNotFoundError());
    }

    const maskedQuestion = maskPersonalData(question);

    // Um só prazo para todas as chamadas ao modelo.
    const deadline = new AbortController();
    const modelSignal = signal
      ? AbortSignal.any([deadline.signal, signal])
      : deadline.signal;
    const timer = setTimeout(
      () => deadline.abort(),
      this.settings.timeLimitInMs,
    );

    try {
      const calls = await this.planner.plan(maskedQuestion, modelSignal);
      const results = await this.runner.run(calls, {
        question,
        courseId,
        currentYear: new Date().getFullYear(),
      });

      const answer: AssistantAnswer = {
        status: 'answered',
        text: null,
        consultedData: results.flatMap(toConsultedData),
        limitations: results.flatMap(({ limitations }) => limitations),
        notice: ASSISTANT_NOTICE,
      };

      if (results.every(({ records }) => records.length === 0)) {
        return right({
          answer: {
            ...answer,
            status: 'inconclusive',
            text: INCONCLUSIVE_MESSAGE,
          },
        });
      }

      onProgress?.({ type: 'data', answer });

      const text = await this.composer.compose(
        maskedQuestion,
        results,
        modelSignal,
      );

      return right({ answer: { ...answer, text: withPrefix(text) } });
    } catch (error) {
      if (error instanceof LanguageModelError) {
        return left(new AssistantUnavailableError(error.reason));
      }

      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}
