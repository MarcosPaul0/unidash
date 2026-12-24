import { FakeLanguageModel } from 'test/language-model/fake-language-model';
import { makeSmallCatalog } from 'test/course-assistant/make-small-catalog';
import { FunctionCallingPlanner } from './function-calling-planner';

let languageModel: FakeLanguageModel;

const plan = () =>
  new FunctionCallingPlanner(languageModel, makeSmallCatalog()).plan(
    'Quantas defesas em 2024?',
    AbortSignal.timeout(1000),
  );

describe('Function calling planner', () => {
  beforeEach(() => {
    languageModel = new FakeLanguageModel();
  });

  it('FCAL-05 offers every tool with only the period filters or the indicator', async () => {
    languageModel.reply([{ name: 'get_works', arguments: { yearFrom: 2024 } }]);

    expect(await plan()).toEqual([{ tool: 'get_works', yearFrom: 2024 }]);

    const [{ system, user, tools }] = languageModel.toolRequests;
    expect(user).toBe('Quantas defesas em 2024?');
    expect(system).toContain('Do not call any tool for individual teachers');
    expect(system).not.toContain('get_works');
    expect(tools).toEqual([
      {
        name: 'get_works',
        description: 'Works.',
        parameters: {
          type: 'object',
          properties: {
            yearFrom: { type: 'integer' },
            yearTo: { type: 'integer' },
            semester: { type: 'string', enum: ['first', 'second'] },
          },
          required: [],
        },
      },
      {
        name: 'get_criterion',
        description: 'Criteria.',
        parameters: {
          type: 'object',
          properties: {
            indicator: { type: 'string', enum: ['1.7', '2.16'] },
          },
          required: ['indicator'],
        },
      },
    ]);
  });
});
