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

  it('FCAL-06 treats a null optional argument as omitted', async () => {
    languageModel.reply([
      {
        name: 'get_works',
        arguments: { yearFrom: 2024, yearTo: 2024, semester: null },
      },
    ]);

    expect(await plan()).toEqual([
      { tool: 'get_works', yearFrom: 2024, yearTo: 2024 },
    ]);
  });

  it.each([
    ['absent', undefined],
    ['null', null],
    ['text', '{"yearFrom":2024}'],
    ['a list', [2024]],
  ])('FCAL-12 refuses arguments that are %s', async (_, args) => {
    languageModel.reply([{ name: 'get_works', arguments: args }]);

    await expect(plan()).rejects.toMatchObject({ reason: 'invalidJson' });
  });

  it('FCAL-08 accepts 4 calls', async () => {
    languageModel.reply(Array(4).fill({ name: 'get_works', arguments: {} }));

    expect(await plan()).toHaveLength(4);
  });

  it.each([
    ['an unknown tool', [{ name: 'drop_table', arguments: {} }]],
    [
      'an unknown tool that names a real one in the arguments',
      [{ name: 'drop_table', arguments: { tool: 'get_works' } }],
    ],
    [
      'an unknown indicator',
      [{ name: 'get_criterion', arguments: { indicator: '9.9' } }],
    ],
    ['no indicator', [{ name: 'get_criterion', arguments: {} }]],
    [
      'a null indicator',
      [{ name: 'get_criterion', arguments: { indicator: null } }],
    ],
    [
      'a year written as text',
      [{ name: 'get_works', arguments: { yearFrom: '2024' } }],
    ],
    [
      'an unknown semester',
      [{ name: 'get_works', arguments: { semester: 'third' } }],
    ],
    ['5 calls', Array(5).fill({ name: 'get_works', arguments: {} })],
  ])('FCAL-08 refuses %s', async (_, calls) => {
    languageModel.reply(calls);

    await expect(plan()).rejects.toMatchObject({ reason: 'invalidJson' });
  });
});
