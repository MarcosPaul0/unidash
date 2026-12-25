import { Test } from '@nestjs/testing';
import { ToolPlanners } from '@/domain/application/assistant-tools/tool-planners';
import { LanguageModel } from '@/domain/application/language-model/language-model';
import { FakeLanguageModel } from 'test/language-model/fake-language-model';
import { EnvService } from '../env/env.service';
import { PrismaService } from '../database/prisma/prisma.service';
import { CourseAssistantModule } from './course-assistant.module';

describe('Course assistant module', () => {
  it.each([
    ['structured_output', { calls: [] }, 1, 0],
    ['function_calling', [], 0, 1],
  ])(
    'FCAL-01 chooses the tools with %s when it is configured',
    async (selection, reply, generated, calledTools) => {
      const languageModel = new FakeLanguageModel();
      languageModel.reply(reply);
      const moduleRef = await Test.createTestingModule({
        imports: [CourseAssistantModule],
      })
        .overrideProvider(EnvService)
        .useValue({
          get: (key: string) =>
            key === 'LLM_TOOL_SELECTION' ? selection : undefined,
        })
        .overrideProvider(PrismaService)
        .useValue({})
        .overrideProvider(LanguageModel)
        .useValue(languageModel)
        .compile();

      await moduleRef
        .get(ToolPlanners)
        .get()
        .plan('Os laboratórios são bons?', AbortSignal.timeout(1000));

      expect(languageModel.requests).toHaveLength(generated);
      expect(languageModel.toolRequests).toHaveLength(calledTools);
    },
  );
});
