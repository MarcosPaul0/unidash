import { Injectable } from '@nestjs/common';
import type { CourseAssistantAnswer, CourseAssistantEvent } from '@repo/shared';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { isAnswerSupported } from '../../course-assistant/answer-validator';
import {
  ANSWER_PREFIX,
  AnswerWriter,
  WrittenAnswer,
} from '../../course-assistant/answer-writer';
import { AssistantSettings } from '../../course-assistant/assistant-settings';
import type {
  AssistantTopic,
  TopicEvidence,
} from '../../course-assistant/assistant-topic';
import { AssistantTopicCatalog } from '../../course-assistant/assistant-topic-catalog';
import { maskPersonalData } from '../../course-assistant/mask-personal-data';
import { mentionsTeacher } from '../../course-assistant/mentions-teacher';
import {
  INDIVIDUAL_TEACHER,
  NO_TOPIC,
  QuestionClassifier,
} from '../../course-assistant/question-classifier';
import { extractAskedYears } from '../../course-assistant/years';
import {
  LanguageModelError,
  LanguageModelFailure,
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

/** O que já dá para mostrar antes de a resposta terminar. */
export type AssistantProgress = Exclude<
  CourseAssistantEvent,
  { type: 'answer' }
>;

interface AskCourseAssistantUseCaseRequest {
  courseId: string;
  question: string;
  /** Abortado quando quem perguntou desiste. */
  signal?: AbortSignal;
  onProgress?: (progress: AssistantProgress) => void;
}

/** Por que a resposta saiu sem o texto do modelo. */
export type WritingFailure = LanguageModelFailure | 'rejected';

type AskCourseAssistantUseCaseResponse = Either<
  ResourceNotFoundError | AssistantUnavailableError,
  { answer: CourseAssistantAnswer; writingFailure: WritingFailure | null }
>;

@Injectable()
export class AskCourseAssistantUseCase {
  constructor(
    private coursesRepository: CoursesRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
    private catalog: AssistantTopicCatalog,
    private classifier: QuestionClassifier,
    private writer: AnswerWriter,
    private settings: AssistantSettings,
  ) {}

  async execute({
    courseId,
    question,
    signal,
    onProgress,
  }: AskCourseAssistantUseCaseRequest): Promise<AskCourseAssistantUseCaseResponse> {
    const course = await this.coursesRepository.findById(courseId);

    if (!course) {
      return left(new ResourceNotFoundError());
    }

    const { teacherCourses } =
      await this.teacherCoursesRepository.findAllByCourseId(courseId);
    const teacherNames = teacherCourses.map(({ teacher }) => teacher.name);

    if (mentionsTeacher(question, teacherNames)) {
      return right({
        answer: emptyAnswer('individual', INDIVIDUAL_MESSAGE),
        writingFailure: null,
      });
    }

    const maskedQuestion = maskPersonalData(question);

    // Um só prazo para as duas chamadas ao modelo.
    const deadline = new AbortController();
    const modelSignal = signal
      ? AbortSignal.any([deadline.signal, signal])
      : deadline.signal;
    const timer = setTimeout(
      () => deadline.abort(),
      this.settings.timeLimitInMs,
    );

    try {
      const topicId = await this.classifier
        .classify(maskedQuestion, modelSignal)
        .catch(asLanguageModelError);

      if (topicId instanceof LanguageModelError) {
        return left(new AssistantUnavailableError(topicId.reason));
      }

      if (topicId === INDIVIDUAL_TEACHER) {
        return right({
          answer: emptyAnswer('individual', INDIVIDUAL_MESSAGE),
          writingFailure: null,
        });
      }

      const topic =
        topicId === NO_TOPIC ? null : this.catalog.findById(topicId);

      if (!topic) {
        return right({
          answer: {
            ...emptyAnswer('unknownTopic', INCONCLUSIVE_MESSAGE),
            availableTopics: this.catalog.topics.map(({ label }) => label),
          },
          writingFailure: null,
        });
      }

      const currentYear = new Date().getFullYear();

      const evidence = await topic.collect({
        courseId,
        askedYears: extractAskedYears(question, currentYear),
        currentYear,
      });

      if (evidence.facts.length === 0) {
        return right({
          answer: {
            ...topicAnswer(topic, evidence, null),
            status: 'inconclusive',
            text: INCONCLUSIVE_MESSAGE,
          },
          writingFailure: null,
        });
      }

      let sentLength = 0;
      onProgress?.({
        type: 'facts',
        answer: topicAnswer(topic, evidence, null),
      });

      const written = await this.writer
        .write(
          maskedQuestion,
          topic,
          evidence,
          modelSignal,
          onProgress &&
            ((partial) => {
              // Sempre do começo até aqui: um trecho reprovado segura o resto.
              if (
                partial.text.length > sentLength &&
                isAnswerSupported(partial, topic, evidence)
              ) {
                sentLength = partial.text.length;
                onProgress({ type: 'text', text: withPrefix(partial.text) });
              }
            }),
        )
        .catch(asLanguageModelError);

      if (written instanceof LanguageModelError) {
        return right({
          answer: topicAnswer(topic, evidence, null),
          writingFailure: written.reason,
        });
      }

      if (!isAnswerSupported(written, topic, evidence)) {
        return right({
          answer: topicAnswer(topic, evidence, null),
          writingFailure: 'rejected',
        });
      }

      return right({
        answer: topicAnswer(topic, evidence, written),
        writingFailure: null,
      });
    } finally {
      clearTimeout(timer);
    }
  }
}

function asLanguageModelError(error: unknown): LanguageModelError {
  if (error instanceof LanguageModelError) {
    return error;
  }

  throw error;
}

function withPrefix(text: string) {
  return `${ANSWER_PREFIX} ${text}`;
}

function topicAnswer(
  topic: AssistantTopic,
  evidence: TopicEvidence,
  written: WrittenAnswer | null,
): CourseAssistantAnswer {
  return {
    status: 'answered',
    topic: { id: topic.id, label: topic.label, indicator: topic.indicator },
    text: written && withPrefix(written.text),
    facts: evidence.facts.map(({ id, text, period }) => ({ id, text, period })),
    citedFactIds: written?.factIds ?? [],
    requirements: evidence.requirements,
    limitations: evidence.limitations,
    availableTopics: [],
    notice: ASSISTANT_NOTICE,
  };
}

function emptyAnswer(
  status: CourseAssistantAnswer['status'],
  text: string,
): CourseAssistantAnswer {
  return {
    status,
    topic: null,
    text,
    facts: [],
    citedFactIds: [],
    requirements: [],
    limitations: [],
    availableTopics: [],
    notice: ASSISTANT_NOTICE,
  };
}
