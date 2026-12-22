import { Injectable } from '@nestjs/common';
import type { CourseAssistantAnswer } from '@repo/shared';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { AnswerWriter, ANSWER_PREFIX } from '../../course-assistant/answer-writer';
import { AssistantTopicCatalog } from '../../course-assistant/assistant-topic-catalog';
import { maskPersonalData } from '../../course-assistant/mask-personal-data';
import { mentionsTeacher } from '../../course-assistant/mentions-teacher';
import {
  INDIVIDUAL_TEACHER,
  QuestionClassifier,
} from '../../course-assistant/question-classifier';
import { extractAskedYears } from '../../course-assistant/years';
import { CoursesRepository } from '../../repositories/courses-repository';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';

export const ASSISTANT_NOTICE =
  'Inferência automática com base nos dados do sistema. Não é avaliação oficial do INEP.';

const INDIVIDUAL_MESSAGE =
  'O assistente só trata de dados agregados do curso, não de docentes individualmente.';

const TIME_LIMIT_IN_MS = 60_000;

interface AskCourseAssistantUseCaseRequest {
  courseId: string;
  question: string;
}

type AskCourseAssistantUseCaseResponse = Either<
  ResourceNotFoundError,
  { answer: CourseAssistantAnswer }
>;

@Injectable()
export class AskCourseAssistantUseCase {
  constructor(
    private coursesRepository: CoursesRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
    private catalog: AssistantTopicCatalog,
    private classifier: QuestionClassifier,
    private writer: AnswerWriter,
  ) {}

  async execute({
    courseId,
    question,
  }: AskCourseAssistantUseCaseRequest): Promise<AskCourseAssistantUseCaseResponse> {
    const course = await this.coursesRepository.findById(courseId);

    if (!course) {
      return left(new ResourceNotFoundError());
    }

    const { teacherCourses } =
      await this.teacherCoursesRepository.findAllByCourseId(courseId);
    const teacherNames = teacherCourses.map(({ teacher }) => teacher.name);

    if (mentionsTeacher(question, teacherNames)) {
      return right({ answer: individualAnswer() });
    }

    const maskedQuestion = maskPersonalData(question);

    // Um só prazo para as duas chamadas ao modelo.
    const deadline = new AbortController();
    const timer = setTimeout(() => deadline.abort(), TIME_LIMIT_IN_MS);

    try {
      const topicId = await this.classifier.classify(
        maskedQuestion,
        deadline.signal,
      );

      if (topicId === INDIVIDUAL_TEACHER) {
        return right({ answer: individualAnswer() });
      }

      const topic = this.catalog.findById(topicId)!;
      const currentYear = new Date().getFullYear();

      const evidence = await topic.collect({
        courseId,
        askedYears: extractAskedYears(question, currentYear),
        currentYear,
      });

      const written = await this.writer.write(
        maskedQuestion,
        topic,
        evidence,
        deadline.signal,
      );

      return right({
        answer: {
          status: 'answered',
          topic: {
            id: topic.id,
            label: topic.label,
            indicator: topic.indicator,
          },
          text: `${ANSWER_PREFIX} ${written.text}`,
          facts: evidence.facts.map(({ id, text, period }) => ({
            id,
            text,
            period,
          })),
          citedFactIds: written.factIds,
          requirements: evidence.requirements,
          limitations: evidence.limitations,
          availableTopics: [],
          notice: ASSISTANT_NOTICE,
        },
      });
    } finally {
      clearTimeout(timer);
    }
  }
}

function individualAnswer(): CourseAssistantAnswer {
  return {
    status: 'individual',
    topic: null,
    text: INDIVIDUAL_MESSAGE,
    facts: [],
    citedFactIds: [],
    requirements: [],
    limitations: [],
    availableTopics: [],
    notice: ASSISTANT_NOTICE,
  };
}
