import { Module } from '@nestjs/common';
import { AnswerWriter } from '@/domain/application/course-assistant/answer-writer';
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
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { DatabaseModule } from '../database/database.module';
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

@Module({
  imports: [DatabaseModule, LanguageModelModule],
  providers: [
    ...TOPICS,
    {
      provide: AssistantTopicCatalog,
      inject: TOPICS,
      useFactory: (...topics: AssistantTopic[]) =>
        new AssistantTopicCatalog(topics),
    },
    QuestionClassifier,
    AnswerWriter,
    AskCourseAssistantUseCase,
  ],
  exports: [AskCourseAssistantUseCase],
})
export class CourseAssistantModule {}
