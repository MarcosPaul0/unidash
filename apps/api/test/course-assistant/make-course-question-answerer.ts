import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { AnswerComposer } from '@/domain/application/assistant-tools/answer-composer';
import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { ToolPlanner } from '@/domain/application/assistant-tools/tool-planner';
import { ToolRunner } from '@/domain/application/assistant-tools/tool-runner';
import { CompletionWorkTool } from '@/domain/application/assistant-tools/tools/completion-work.tool';
import { AnswerCourseQuestionUseCase } from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { makeCourse } from 'test/factories/make-course';
import { FakeLanguageModel } from 'test/language-model/fake-language-model';
import { InMemoryCourseCompletionWorkDataRepository } from 'test/repositories/in-memory-course-completion-work-data-repository';
import { InMemoryCoursesRepository } from 'test/repositories/in-memory-courses-repository';

/** O assistente com tools, sobre repositórios em memória e um modelo falso. */
export function makeCourseQuestionAnswerer({ timeLimitInMs = 60_000 } = {}) {
  const courseId = 'course-1';
  const languageModel = new FakeLanguageModel();
  const coursesRepository = new InMemoryCoursesRepository();
  const repositories = {
    works: new InMemoryCourseCompletionWorkDataRepository(),
  };

  coursesRepository.courses.push(makeCourse({}, new UniqueEntityId(courseId)));

  const catalog = new AssistantToolCatalog([
    new CompletionWorkTool(repositories.works),
  ]);
  const sut = new AnswerCourseQuestionUseCase(
    coursesRepository,
    new ToolPlanner(languageModel, catalog),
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
