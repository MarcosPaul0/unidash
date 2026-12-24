import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { AnswerWriter } from '@/domain/application/course-assistant/answer-writer';
import { AssistantTopicCatalog } from '@/domain/application/course-assistant/assistant-topic-catalog';
import { QuestionClassifier } from '@/domain/application/course-assistant/question-classifier';
import { InternshipTopic } from '@/domain/application/course-assistant/topics/internship.topic';
import { ComplementaryActivitiesTopic } from '@/domain/application/course-assistant/topics/complementary-activities.topic';
import { CompletionWorkTopic } from '@/domain/application/course-assistant/topics/completion-work.topic';
import { StudentSupportTopic } from '@/domain/application/course-assistant/topics/student-support.topic';
import { VacanciesTopic } from '@/domain/application/course-assistant/topics/vacancies.topic';
import { CourseBoardsTopic } from '@/domain/application/course-assistant/topics/course-boards.topic';
import { CoordinationTopic } from '@/domain/application/course-assistant/topics/coordination.topic';
import { DeparturesTopic } from '@/domain/application/course-assistant/topics/departures.topic';
import { IncomingStudentsTopic } from '@/domain/application/course-assistant/topics/incoming-students.topic';
import { TeacherProductionsTopic } from '@/domain/application/course-assistant/topics/teacher-productions.topic';
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { TeacherProps } from '@/domain/entities/teacher';
import { makeCourse } from 'test/factories/make-course';
import { makeTeacher } from 'test/factories/make-teacher';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';
import { FakeLanguageModel } from 'test/language-model/fake-language-model';
import { InMemoryCourseInternshipDataRepository } from 'test/repositories/in-memory-course-internship-data-repository copy';
import { InMemoryCourseTeachingComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-teaching-complementary-activities-data-repository';
import { InMemoryCourseSearchComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-search-complementary-activities-data-repository';
import { InMemoryCourseExtensionComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-extension-complementary-activities-data-repository';
import { InMemoryCourseExtensionActivitiesDataRepository } from 'test/repositories/in-memory-course-extension-activities-data-repository';
import { InMemoryCourseCompletionWorkDataRepository } from 'test/repositories/in-memory-course-completion-work-data-repository';
import { InMemoryCourseStudentsDataRepository } from 'test/repositories/in-memory-course-students-data-repository';
import { InMemoryCourseActiveStudentsDataRepository } from 'test/repositories/in-memory-course-active-students-data-repository';
import { InMemoryCourseCoordinationDataRepository } from 'test/repositories/in-memory-course-coordination-data-repository';
import { InMemoryCourseDepartureDataRepository } from 'test/repositories/in-memory-course-departure-data-repository';
import { InMemoryCourseRegistrationLockDataRepository } from 'test/repositories/in-memory-course-registration-lock-data-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';
import { InMemoryCoursesRepository } from 'test/repositories/in-memory-courses-repository';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryTeacherTechnicalScientificProductionsDataRepository } from 'test/repositories/in-memory-teacher-technical-scientific-productions-data-repository';

/** O assistente completo sobre repositórios em memória e um modelo falso. */
export function makeCourseAssistant({ timeLimitInMs = 60_000 } = {}) {
  const courseId = 'course-1';
  const languageModel = new FakeLanguageModel();
  const coursesRepository = new InMemoryCoursesRepository();
  const teacherCoursesRepository = new InMemoryTeacherCoursesRepository();
  const productionsRepository =
    new InMemoryTeacherTechnicalScientificProductionsDataRepository();

  const studentsRepository = new InMemoryStudentsRepository();
  const repositories = {
    internships: new InMemoryCourseInternshipDataRepository(),
    teaching: new InMemoryCourseTeachingComplementaryActivitiesDataRepository(),
    search: new InMemoryCourseSearchComplementaryActivitiesDataRepository(),
    extensionComplementary:
      new InMemoryCourseExtensionComplementaryActivitiesDataRepository(),
    extension: new InMemoryCourseExtensionActivitiesDataRepository(),
    works: new InMemoryCourseCompletionWorkDataRepository(),
    students: new InMemoryCourseStudentsDataRepository(),
    activeStudents: new InMemoryCourseActiveStudentsDataRepository(),
    coordination: new InMemoryCourseCoordinationDataRepository(),
    departures: new InMemoryCourseDepartureDataRepository(),
    locks: new InMemoryCourseRegistrationLockDataRepository(),
    incoming: new InMemoryStudentIncomingDataRepository(studentsRepository),
  };

  coursesRepository.courses.push(makeCourse({}, new UniqueEntityId(courseId)));

  const catalog = new AssistantTopicCatalog([
    new InternshipTopic(repositories.internships),
    new ComplementaryActivitiesTopic(
      repositories.teaching,
      repositories.search,
      repositories.extensionComplementary,
      repositories.extension,
    ),
    new CompletionWorkTopic(repositories.works),
    new StudentSupportTopic(
      repositories.teaching,
      repositories.extensionComplementary,
    ),
    new VacanciesTopic(
      repositories.students,
      repositories.activeStudents,
      teacherCoursesRepository,
    ),
    new CourseBoardsTopic(repositories.coordination),
    new CoordinationTopic(repositories.coordination),
    new DeparturesTopic(
      repositories.departures,
      repositories.activeStudents,
      repositories.locks,
    ),
    new IncomingStudentsTopic(repositories.incoming),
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
    { timeLimitInMs },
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

  return {
    sut,
    ask,
    addTeacher,
    courseId,
    catalog,
    languageModel,
    repositories,
    studentsRepository,
  };
}
