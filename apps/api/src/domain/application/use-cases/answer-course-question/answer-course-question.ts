import { Injectable } from '@nestjs/common';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AnswerComposer } from '../../assistant-tools/answer-composer';
import { withPrefix } from '../../assistant-tools/answer-prefix';
import type {
  AssistantAnswer,
  AssistantProgress,
} from '../../assistant-tools/assistant-answer';
import { AssistantToolCatalog } from '../../assistant-tools/assistant-tool-catalog';
import { resolveRequirements } from '../../assistant-tools/inep-criteria';
import type { ToolSelection } from '../../assistant-tools/tool-planner';
import { ToolPlanners } from '../../assistant-tools/tool-planners';
import {
  toConsultedCalculations,
  toConsultedData,
} from '../../assistant-tools/tool-result';
import { ToolRunner } from '../../assistant-tools/tool-runner';
import { AssistantSettings } from '../../course-assistant/assistant-settings';
import { maskPersonalData } from '../../course-assistant/mask-personal-data';
import { mentionsTeacher } from '../../course-assistant/mentions-teacher';
import { extractAskedYears } from '../../course-assistant/years';
import {
  LanguageModelError,
  type LanguageModelFailure,
} from '../../language-model/language-model';
import { CoursesRepository } from '../../repositories/courses-repository';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';
import { AssistantUnavailableError } from '../errors/assistant-unavailable-error';

export const ASSISTANT_NOTICE =
  'Inferência automática com base nos dados do sistema. Não é avaliação oficial do INEP.';

const INDIVIDUAL_MESSAGE =
  'O assistente só trata de dados agregados do curso, não de docentes individualmente.';

const INCONCLUSIVE_MESSAGE =
  'Não é possível chegar a uma conclusão com os dados do sistema.';

interface AnswerCourseQuestionUseCaseRequest {
  courseId: string;
  question: string;
  /** Abortado quando quem perguntou desiste. */
  signal?: AbortSignal;
  onProgress?: (progress: AssistantProgress) => void;
  /** Sem ela, vale a estratégia configurada; a avaliação compara as duas. */
  toolSelection?: ToolSelection;
}

/** Por que a resposta saiu sem o texto do modelo. */
export type WritingFailure = LanguageModelFailure | 'rejected';

type AnswerCourseQuestionUseCaseResponse = Either<
  ResourceNotFoundError | AssistantUnavailableError,
  { answer: AssistantAnswer; writingFailure: WritingFailure | null }
>;

@Injectable()
export class AnswerCourseQuestionUseCase {
  constructor(
    private coursesRepository: CoursesRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
    private catalog: AssistantToolCatalog,
    private planners: ToolPlanners,
    private runner: ToolRunner,
    private composer: AnswerComposer,
    private settings: AssistantSettings,
  ) {}

  async execute({
    courseId,
    question,
    signal,
    onProgress,
    toolSelection,
  }: AnswerCourseQuestionUseCaseRequest): Promise<AnswerCourseQuestionUseCaseResponse> {
    const course = await this.coursesRepository.findById(courseId);

    if (!course) {
      return left(new ResourceNotFoundError());
    }

    const { teacherCourses } =
      await this.teacherCoursesRepository.findAllByCourseId(courseId);
    const teacherNames = teacherCourses.map(({ teacher }) => teacher.name);

    if (mentionsTeacher(question, teacherNames)) {
      return withoutModelText({
        status: 'individual',
        text: INDIVIDUAL_MESSAGE,
      });
    }

    const maskedQuestion = maskPersonalData(question);
    const currentYear = new Date().getFullYear();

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
      const calls = await this.planners
        .get(toolSelection)
        .plan(maskedQuestion, modelSignal)
        .catch(asLanguageModelError);

      if (calls instanceof LanguageModelError) {
        return left(new AssistantUnavailableError(calls.reason));
      }

      if (calls.length === 0) {
        return withoutModelText({
          status: 'inconclusive',
          text: INCONCLUSIVE_MESSAGE,
          availableCategories: this.catalog.tools.map(({ label }) => label),
        });
      }

      const results = await this.runner.run(calls, {
        question,
        courseId,
        currentYear,
      });
      const { requirements, limitations } = resolveRequirements(results);
      const consulted = {
        consultedData: results.flatMap(toConsultedData),
        requirements,
        limitations: [
          ...results.flatMap((result) => result.limitations),
          ...limitations,
        ],
      };

      if (results.every(({ records }) => records.length === 0)) {
        return withoutModelText({
          ...consulted,
          status: 'inconclusive',
          text: INCONCLUSIVE_MESSAGE,
        });
      }

      const answer = { ...EMPTY_ANSWER, ...consulted };
      onProgress?.({ type: 'data', answer });

      const composed = await this.composer
        .compose(maskedQuestion, {
          results,
          askedYears: extractAskedYears(question, currentYear),
          signal: modelSignal,
        })
        .catch(asLanguageModelError);

      // Os dados já foram consultados: quem perguntou fica com eles.
      if (composed === null || composed instanceof LanguageModelError) {
        return right({ answer, writingFailure: composed?.reason ?? 'rejected' });
      }

      return right({
        answer: {
          ...answer,
          text: withPrefix(composed.text),
          consultedData: [
            ...answer.consultedData,
            ...toConsultedCalculations(composed.calculations),
          ],
        },
        writingFailure: null,
      });
    } finally {
      clearTimeout(timer);
    }
  }
}

const EMPTY_ANSWER: AssistantAnswer = {
  status: 'answered',
  text: null,
  consultedData: [],
  requirements: [],
  limitations: [],
  availableCategories: [],
  notice: ASSISTANT_NOTICE,
};

/** Resposta que o código dá sozinho, sem pedir texto ao modelo. */
function withoutModelText(
  answer: Partial<AssistantAnswer>,
): AnswerCourseQuestionUseCaseResponse {
  return right({
    answer: { ...EMPTY_ANSWER, ...answer },
    writingFailure: null,
  });
}

function asLanguageModelError(error: unknown): LanguageModelError {
  if (error instanceof LanguageModelError) {
    return error;
  }

  throw error;
}
