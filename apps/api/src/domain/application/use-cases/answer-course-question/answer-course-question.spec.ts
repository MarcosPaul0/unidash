import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { makeCourseQuestionAnswerer } from 'test/course-assistant/make-course-question-answerer';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import type { AssistantProgress } from '../../assistant-tools/assistant-answer';
import { LanguageModelError } from '../../language-model/language-model';
import { AssistantUnavailableError } from '../errors/assistant-unavailable-error';

const QUESTION = 'Quantos TCCs foram defendidos?';
const PLAN = { calls: [{ tool: 'get_completion_work' }] };

let assistant: ReturnType<typeof makeCourseQuestionAnswerer>;

function addWork(year: number, defenses: number) {
  assistant.repositories.works.courseCompletionWorkData.push(
    makeCourseCompletionWorkData({
      year,
      defenses,
      enrollments: 35,
      abandonments: 9,
    }),
  );
}

describe('Answer course question', () => {
  beforeEach(() => {
    assistant = makeCourseQuestionAnswerer();
    addWork(2023, 14);
    addWork(2024, 16);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ATOL-01 runs the tools the model chose and answers from their results', async () => {
    assistant.languageModel.reply(PLAN, 'Em 2024 houve 16 defesas de TCC.');

    const answer = await assistant.ask(QUESTION);

    const [plan] = assistant.languageModel.requests;
    expect(plan.user).toContain(QUESTION);
    expect(plan.system).toContain('get_completion_work');

    const [writing] = assistant.languageModel.writings;
    expect(writing.user).toContain(QUESTION);
    expect(writing.user).toContain('"year":2024');
    expect(writing.user).toContain('"tccDefenses_defesas":16');

    expect(answer).toMatchObject({
      status: 'answered',
      text: 'Com base nos dados do sistema, podemos inferir que em 2024 houve 16 defesas de TCC.',
    });
    expect(answer.consultedData).toEqual([
      {
        label: 'Trabalho de conclusão de curso',
        period: '2024',
        values: [
          expect.objectContaining({ label: 'Matrículas em TCC', value: '35' }),
          expect.objectContaining({ label: 'Defesas de TCC', value: '16' }),
          expect.objectContaining({ label: 'Abandonos de TCC', value: '9' }),
        ],
      },
      expect.objectContaining({ period: '2023' }),
    ]);
  });

  it('ATOL-01 sends the consulted data before the model writes', async () => {
    const progress: AssistantProgress[] = [];
    let sentBeforeWriting = 0;
    assistant.languageModel.reply(PLAN, () => {
      sentBeforeWriting = progress.length;
      return 'Em 2024 houve 16 defesas.';
    });

    await assistant.sut.execute({
      courseId: assistant.courseId,
      question: QUESTION,
      onProgress: (event) => progress.push(event),
    });

    expect(sentBeforeWriting).toBe(1);
    expect(progress[0]).toMatchObject({ type: 'data', answer: { text: null } });
    expect(progress[0].answer.consultedData).toHaveLength(2);
  });

  it('ATOL-01 does not write the opening twice when the model repeats it', async () => {
    assistant.languageModel.reply(
      PLAN,
      'Com base nos dados do sistema, podemos inferir que houve 16 defesas em 2024.',
    );

    expect((await assistant.ask(QUESTION)).text).toBe(
      'Com base nos dados do sistema, podemos inferir que houve 16 defesas em 2024.',
    );
  });

  it('ATOL-01 reports a missing course without calling the model', async () => {
    const result = await assistant.sut.execute({
      courseId: 'outro',
      question: QUESTION,
    });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(assistant.languageModel.requests).toEqual([]);
  });

  it('ATOL-23 does not conclude when no tool has any record', async () => {
    assistant.repositories.works.courseCompletionWorkData = [];
    assistant.languageModel.reply(PLAN);

    expect(await assistant.ask(QUESTION)).toMatchObject({
      status: 'inconclusive',
      text: 'Não é possível chegar a uma conclusão com os dados do sistema.',
      consultedData: [],
      limitations: ['Não há registros de "Trabalho de conclusão de curso".'],
    });
    expect(assistant.languageModel.writings).toEqual([]);
  });

  it('ATOL-10 orders the final answer in Brazilian Portuguese', async () => {
    assistant.languageModel.reply(PLAN, 'Houve 16 defesas em 2024.');

    await assistant.ask(QUESTION);

    expect(assistant.languageModel.writings[0].system).toMatch(
      /final answer, in Brazilian Portuguese \(pt-BR\)/,
    );
  });

  it.each([
    ['the model fails', new LanguageModelError('unavailable'), 'unavailable'],
    ['the plan has another shape', { tools: [] }, 'invalidJson'],
    [
      'the plan names an unknown tool',
      { calls: [{ tool: 'drop_table' }] },
      'invalidJson',
    ],
  ])('ATOL-20 is unavailable when %s', async (_, reply, reason) => {
    assistant.languageModel.reply(reply);

    const { value } = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: QUESTION,
    });

    expect(value).toBeInstanceOf(AssistantUnavailableError);
    expect(value).toMatchObject({
      reason,
      message:
        'O assistente está indisponível no momento. Tente novamente em instantes.',
    });
  });

  it('ATOL-20 is unavailable when the plan takes longer than the limit', async () => {
    vi.useFakeTimers();
    assistant.languageModel.reply(
      ({ signal }) =>
        new Promise((_, reject) =>
          signal.addEventListener('abort', () =>
            reject(new LanguageModelError('timeout')),
          ),
        ),
    );

    const execution = assistant.sut.execute({
      courseId: assistant.courseId,
      question: QUESTION,
    });
    await vi.advanceTimersByTimeAsync(60_000);

    expect((await execution).value).toMatchObject({ reason: 'timeout' });
  });
});
