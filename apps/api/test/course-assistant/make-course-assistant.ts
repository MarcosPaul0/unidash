import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { AnswerWriter } from '@/domain/application/course-assistant/answer-writer';
import { AssistantTopicCatalog } from '@/domain/application/course-assistant/assistant-topic-catalog';
import { QuestionClassifier } from '@/domain/application/course-assistant/question-classifier';
import { TeacherProductionsTopic } from '@/domain/application/course-assistant/topics/teacher-productions.topic';
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { TeacherProps } from '@/domain/entities/teacher';
import { makeCourse } from 'test/factories/make-course';
import { makeTeacher } from 'test/factories/make-teacher';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';
import { FakeLanguageModel } from 'test/language-model/fake-language-model';
import { InMemoryCoursesRepository } from 'test/repositories/in-memory-courses-repository';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryTeacherTechnicalScientificProductionsDataRepository } from 'test/repositories/in-memory-teacher-technical-scientific-productions-data-repository';

/** O assistente completo sobre repositórios em memória e um modelo falso. */
export function makeCourseAssistant() {
  const courseId = 'course-1';
  const languageModel = new FakeLanguageModel();
  const coursesRepository = new InMemoryCoursesRepository();
  const teacherCoursesRepository = new InMemoryTeacherCoursesRepository();
  const productionsRepository =
    new InMemoryTeacherTechnicalScientificProductionsDataRepository();

  coursesRepository.courses.push(
    makeCourse({}, new UniqueEntityId(courseId)),
  );

  const catalog = new AssistantTopicCatalog([
    new TeacherProductionsTopic(
      productionsRepository,
      teacherCoursesRepository,
    ),
  ]);

  const sut = new AskCourseAssistantUseCase(
    coursesRepository,
    teacherCoursesRepository,
    catalog,
    new QuestionClassifier(languageModel, catalog),
    new AnswerWriter(languageModel),
  );

  /** Docente do curso com o total de produções de cada ano informado. */
  function addTeacher(
    productionsByYear: Record<number, number> = {},
    props: Partial<TeacherProps> = {},
  ) {
    const teacher = makeTeacher(props);

    teacherCoursesRepository.teacherCourses.push(
      makeTeacherCourse({
        teacher,
        course: makeCourse({}, new UniqueEntityId(courseId)),
      }),
    );

    Object.entries(productionsByYear).forEach(([year, total]) =>
      productionsRepository.teacherTechnicalScientificProductionsData.push(
        makeTeacherTechnicalScientificProductionsData({
          teacherId: teacher.id.toString(),
          year: Number(year),
          periodicals: total,
          congress: 0,
          booksChapter: 0,
          programs: 0,
          abstracts: 0,
        }),
      ),
    );

    return teacher;
  }

  async function ask(question: string) {
    const result = await sut.execute({ courseId, question });

    if (result.isLeft()) {
      throw result.value;
    }

    return result.value.answer;
  }

  return { sut, ask, addTeacher, courseId, catalog, languageModel };
}
