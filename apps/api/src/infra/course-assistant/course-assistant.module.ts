import { Module } from '@nestjs/common';
import { AnswerComposer } from '@/domain/application/assistant-tools/answer-composer';
import type { AssistantTool } from '@/domain/application/assistant-tools/assistant-tool';
import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { FunctionCallingPlanner } from '@/domain/application/assistant-tools/function-calling-planner';
import { StructuredOutputPlanner } from '@/domain/application/assistant-tools/structured-output-planner';
import { ToolPlanners } from '@/domain/application/assistant-tools/tool-planners';
import { ToolRunner } from '@/domain/application/assistant-tools/tool-runner';
import { ActiveStudentsTool } from '@/domain/application/assistant-tools/tools/active-students.tool';
import { DeparturesTool } from '@/domain/application/assistant-tools/tools/departures.tool';
import { RegistrationLocksTool } from '@/domain/application/assistant-tools/tools/registration-locks.tool';
import { AdmissionsTool } from '@/domain/application/assistant-tools/tools/admissions.tool';
import { CompletionWorkTool } from '@/domain/application/assistant-tools/tools/completion-work.tool';
import { InepCriterionTool } from '@/domain/application/assistant-tools/tools/inep-criterion.tool';
import { InternshipsTool } from '@/domain/application/assistant-tools/tools/internships.tool';
import { StudentActivitiesTool } from '@/domain/application/assistant-tools/tools/student-activities.tool';
import { CoordinationTool } from '@/domain/application/assistant-tools/tools/coordination.tool';
import { TeacherProductionsTool } from '@/domain/application/assistant-tools/tools/teacher-productions.tool';
import { TeacherProjectsTool } from '@/domain/application/assistant-tools/tools/teacher-projects.tool';
import { TeacherWorkloadTool } from '@/domain/application/assistant-tools/tools/teacher-workload.tool';
import { IncomingStudentProfileTool } from '@/domain/application/assistant-tools/tools/incoming-student-profile.tool';
import { AnswerWriter } from '@/domain/application/course-assistant/answer-writer';
import { AssistantSettings } from '@/domain/application/course-assistant/assistant-settings';
import type { AssistantTopic } from '@/domain/application/course-assistant/assistant-topic';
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
import { AnswerCourseQuestionUseCase } from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { DatabaseModule } from '../database/database.module';
import { EnvModule } from '../env/env.module';
import { EnvService } from '../env/env.service';
import { LanguageModelModule } from '../language-model/language-model.module';

const TOPICS = [
  InternshipTopic,
  ComplementaryActivitiesTopic,
  CompletionWorkTopic,
  StudentSupportTopic,
  VacanciesTopic,
  CourseBoardsTopic,
  CoordinationTopic,
  TeacherProductionsTopic,
  DeparturesTopic,
  IncomingStudentsTopic,
];

const TOOLS = [
  ActiveStudentsTool,
  DeparturesTool,
  RegistrationLocksTool,
  AdmissionsTool,
  CompletionWorkTool,
  InternshipsTool,
  StudentActivitiesTool,
  CoordinationTool,
  TeacherProductionsTool,
  TeacherProjectsTool,
  TeacherWorkloadTool,
  IncomingStudentProfileTool,
  InepCriterionTool,
];

@Module({
  imports: [DatabaseModule, EnvModule, LanguageModelModule],
  providers: [
    ...TOPICS,
    ...TOOLS,
    {
      provide: AssistantToolCatalog,
      inject: TOOLS,
      useFactory: (...tools: AssistantTool[]) =>
        new AssistantToolCatalog(tools),
    },
    {
      provide: AssistantTopicCatalog,
      inject: TOPICS,
      useFactory: (...topics: AssistantTopic[]) =>
        new AssistantTopicCatalog(topics),
    },
    {
      provide: AssistantSettings,
      inject: [EnvService],
      useFactory: (envService: EnvService): AssistantSettings => ({
        timeLimitInMs: envService.get('LLM_TIMEOUT_SECONDS') * 1000,
      }),
    },
    QuestionClassifier,
    AnswerWriter,
    AskCourseAssistantUseCase,
    StructuredOutputPlanner,
    FunctionCallingPlanner,
    {
      provide: ToolPlanners,
      inject: [StructuredOutputPlanner, FunctionCallingPlanner, EnvService],
      useFactory: (
        structured_output: StructuredOutputPlanner,
        function_calling: FunctionCallingPlanner,
        envService: EnvService,
      ) =>
        new ToolPlanners(
          { structured_output, function_calling },
          envService.get('LLM_TOOL_SELECTION'),
        ),
    },
    ToolRunner,
    AnswerComposer,
    AnswerCourseQuestionUseCase,
  ],
  exports: [AskCourseAssistantUseCase],
})
export class CourseAssistantModule {}
