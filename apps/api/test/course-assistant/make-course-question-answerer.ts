import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { AnswerComposer } from '@/domain/application/assistant-tools/answer-composer';
import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { FunctionCallingPlanner } from '@/domain/application/assistant-tools/function-calling-planner';
import { StructuredOutputPlanner } from '@/domain/application/assistant-tools/structured-output-planner';
import type { ToolSelection } from '@/domain/application/assistant-tools/tool-planner';
import { ToolPlanners } from '@/domain/application/assistant-tools/tool-planners';
import { ToolRunner } from '@/domain/application/assistant-tools/tool-runner';
import { CompletionWorkTool } from '@/domain/application/assistant-tools/tools/completion-work.tool';
import { ActiveStudentsTool } from '@/domain/application/assistant-tools/tools/active-students.tool';
import { AdmissionsTool } from '@/domain/application/assistant-tools/tools/admissions.tool';
import { CoordinationTool } from '@/domain/application/assistant-tools/tools/coordination.tool';
import { DeparturesTool } from '@/domain/application/assistant-tools/tools/departures.tool';
import { IncomingStudentProfileTool } from '@/domain/application/assistant-tools/tools/incoming-student-profile.tool';
import { InepCriterionTool } from '@/domain/application/assistant-tools/tools/inep-criterion.tool';
import { InternshipsTool } from '@/domain/application/assistant-tools/tools/internships.tool';
import { RegistrationLocksTool } from '@/domain/application/assistant-tools/tools/registration-locks.tool';
import { StudentActivitiesTool } from '@/domain/application/assistant-tools/tools/student-activities.tool';
import { TeacherProductionsTool } from '@/domain/application/assistant-tools/tools/teacher-productions.tool';
import { TeacherProjectsTool } from '@/domain/application/assistant-tools/tools/teacher-projects.tool';
import { TeacherWorkloadTool } from '@/domain/application/assistant-tools/tools/teacher-workload.tool';
import { AnswerCourseQuestionUseCase } from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { makeCourse } from 'test/factories/make-course';
import { FakeLanguageModel } from 'test/language-model/fake-language-model';
import { InMemoryCourseCompletionWorkDataRepository } from 'test/repositories/in-memory-course-completion-work-data-repository';
import { InMemoryCoursesRepository } from 'test/repositories/in-memory-courses-repository';
import { InMemoryCourseActiveStudentsDataRepository } from 'test/repositories/in-memory-course-active-students-data-repository';
import { InMemoryCourseDepartureDataRepository } from 'test/repositories/in-memory-course-departure-data-repository';
import { InMemoryCourseRegistrationLockDataRepository } from 'test/repositories/in-memory-course-registration-lock-data-repository';
import { InMemoryCourseStudentsDataRepository } from 'test/repositories/in-memory-course-students-data-repository';
import { InMemoryCourseInternshipDataRepository } from 'test/repositories/in-memory-course-internship-data-repository copy';
import { InMemoryCourseTeachingComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-teaching-complementary-activities-data-repository';
import { InMemoryCourseSearchComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-search-complementary-activities-data-repository';
import { InMemoryCourseExtensionComplementaryActivitiesDataRepository } from 'test/repositories/in-memory-course-extension-complementary-activities-data-repository';
import { InMemoryCourseExtensionActivitiesDataRepository } from 'test/repositories/in-memory-course-extension-activities-data-repository';
import { InMemoryCourseCoordinationDataRepository } from 'test/repositories/in-memory-course-coordination-data-repository';
import { InMemoryCourseTeacherWorkloadDataRepository } from 'test/repositories/in-memory-course-teacher-workload-data-repository';
import { InMemoryTeacherCoursesRepository } from 'test/repositories/in-memory-teacher-courses-repository';
import { InMemoryTeacherTechnicalScientificProductionsDataRepository } from 'test/repositories/in-memory-teacher-technical-scientific-productions-data-repository';
import { InMemoryTeacherResearchAndExtensionProjectsDataRepository } from 'test/repositories/in-memory-teacher-research-and-extension-projects-data-repository';
import { InMemoryStudentIncomingDataRepository } from 'test/repositories/in-memory-student-incoming-data-repository';
import { InMemoryStudentsRepository } from 'test/repositories/in-memory-students-repository';

/** O assistente com tools, sobre repositórios em memória e um modelo falso. */
export function makeCourseQuestionAnswerer({
  timeLimitInMs = 60_000,
  toolSelection = 'structured_output' as ToolSelection,
} = {}) {
  const courseId = 'course-1';
  const languageModel = new FakeLanguageModel();
  const coursesRepository = new InMemoryCoursesRepository();
  const students = new InMemoryStudentsRepository();
  const repositories = {
    students,
    incoming: new InMemoryStudentIncomingDataRepository(students),
    activeStudents: new InMemoryCourseActiveStudentsDataRepository(),
    departures: new InMemoryCourseDepartureDataRepository(),
    locks: new InMemoryCourseRegistrationLockDataRepository(),
    admissions: new InMemoryCourseStudentsDataRepository(),
    internships: new InMemoryCourseInternshipDataRepository(),
    teaching: new InMemoryCourseTeachingComplementaryActivitiesDataRepository(),
    research: new InMemoryCourseSearchComplementaryActivitiesDataRepository(),
    extensionComplementary: new InMemoryCourseExtensionComplementaryActivitiesDataRepository(),
    extension: new InMemoryCourseExtensionActivitiesDataRepository(),
    coordination: new InMemoryCourseCoordinationDataRepository(),
    workloads: new InMemoryCourseTeacherWorkloadDataRepository(),
    teacherCourses: new InMemoryTeacherCoursesRepository(),
    productions: new InMemoryTeacherTechnicalScientificProductionsDataRepository(),
    projects: new InMemoryTeacherResearchAndExtensionProjectsDataRepository(),
    works: new InMemoryCourseCompletionWorkDataRepository(),
  };

  coursesRepository.courses.push(makeCourse({}, new UniqueEntityId(courseId)));

  const catalog = new AssistantToolCatalog([
    new ActiveStudentsTool(
      repositories.activeStudents,
      repositories.teacherCourses,
    ),
    new DeparturesTool(repositories.departures, repositories.activeStudents),
    new RegistrationLocksTool(repositories.locks),
    new AdmissionsTool(repositories.admissions),
    new CompletionWorkTool(repositories.works),
    new InternshipsTool(repositories.internships),
    new StudentActivitiesTool(
      repositories.teaching,
      repositories.research,
      repositories.extensionComplementary,
      repositories.extension,
    ),
    new CoordinationTool(repositories.coordination),
    new TeacherProductionsTool(
      repositories.productions,
      repositories.teacherCourses,
    ),
    new TeacherProjectsTool(repositories.projects, repositories.teacherCourses),
    new TeacherWorkloadTool(repositories.workloads),
    new IncomingStudentProfileTool(repositories.incoming),
    new InepCriterionTool(),
  ]);
  const sut = new AnswerCourseQuestionUseCase(
    coursesRepository,
    repositories.teacherCourses,
    catalog,
    new ToolPlanners(
      {
        structured_output: new StructuredOutputPlanner(languageModel, catalog),
        function_calling: new FunctionCallingPlanner(languageModel, catalog),
      },
      toolSelection,
    ),
    new ToolRunner(catalog),
    new AnswerComposer(languageModel),
    { timeLimitInMs },
  );

  async function ask(question: string) {
    const result = await sut.execute({ courseId, question });

    if (result.isLeft()) {
      throw result.value;
    }

    return result.value.answer;
  }

  return { sut, ask, courseId, catalog, languageModel, repositories };
}
