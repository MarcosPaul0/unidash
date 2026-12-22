import { Module } from '@nestjs/common';
import { AnswerWriter } from '@/domain/application/course-assistant/answer-writer';
import type { AssistantTopic } from '@/domain/application/course-assistant/assistant-topic';
import { AssistantTopicCatalog } from '@/domain/application/course-assistant/assistant-topic-catalog';
import { QuestionClassifier } from '@/domain/application/course-assistant/question-classifier';
import { TeacherProductionsTopic } from '@/domain/application/course-assistant/topics/teacher-productions.topic';
import { AskCourseAssistantUseCase } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { DatabaseModule } from '../database/database.module';
import { LanguageModelModule } from '../language-model/language-model.module';

const TOPICS = [TeacherProductionsTopic];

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
