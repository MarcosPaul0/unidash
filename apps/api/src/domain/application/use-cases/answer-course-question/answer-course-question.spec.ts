import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import { makeCourseQuestionAnswerer } from 'test/course-assistant/make-course-question-answerer';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { makeTeacher } from 'test/factories/make-teacher';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';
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

  it('FCAL-01 runs the tools the model called and answers from their results', async () => {
    assistant = makeCourseQuestionAnswerer({
      toolSelection: 'function_calling',
    });
    addWork(2023, 14);
    addWork(2024, 16);
    assistant.languageModel.reply(
      [{ name: 'get_completion_work', arguments: { yearFrom: 2024 } }],
      'Em 2024 houve 16 defesas de TCC.',
    );

    const answer = await assistant.ask('Quantos TCCs foram defendidos em 2024?');

    expect(answer).toMatchObject({
      status: 'answered',
      text: 'Com base nos dados do sistema, podemos inferir que em 2024 houve 16 defesas de TCC.',
      consultedData: [
        { label: 'Trabalho de conclusão de curso', period: '2024' },
      ],
    });
    expect(assistant.languageModel.requests).toEqual([]);
  });

  it('FCAL-07 does not conclude, and does not ask again, when the model calls no tool', async () => {
    assistant = makeCourseQuestionAnswerer({
      toolSelection: 'function_calling',
    });
    assistant.languageModel.reply([]);

    expect(await assistant.ask('Muita gente desiste do TCC?')).toMatchObject({
      status: 'inconclusive',
      text: 'Não é possível chegar a uma conclusão com os dados do sistema.',
      consultedData: [],
    });
    expect(assistant.languageModel.toolRequests).toHaveLength(1);
    expect(assistant.languageModel.requests).toEqual([]);
    expect(assistant.languageModel.writings).toEqual([]);
  });

  it('FCAL-04 uses the strategy the caller names, whatever is configured', async () => {
    const execute = (toolSelection?: 'structured_output' | 'function_calling') =>
      assistant.sut.execute({
        courseId: assistant.courseId,
        question: QUESTION,
        toolSelection,
      });
    const TEXT = 'Em 2024 houve 16 defesas de TCC.';
    assistant.languageModel.reply(
      [{ name: 'get_completion_work', arguments: {} }],
      TEXT,
      PLAN,
      TEXT,
      PLAN,
      TEXT,
    );

    const called = await execute('function_calling');
    expect(assistant.languageModel.toolRequests).toHaveLength(1);
    expect(assistant.languageModel.requests).toHaveLength(0);

    const structured = await execute('structured_output');
    await execute();
    expect(assistant.languageModel.toolRequests).toHaveLength(1);
    expect(assistant.languageModel.requests).toHaveLength(2);

    expect(called.isRight()).toBe(true);
    expect(called.value).toEqual(structured.value);
    const [first, second] = assistant.languageModel.writings;
    expect(first.system).toBe(second.system);
    expect(first.user).toBe(second.user);
  });

  it.each([
    ['function_calling', 1, 0],
    ['structured_output', 0, 1],
  ] as const)(
    'FCAL-09 reports the failure of %s without trying the other strategy',
    async (toolSelection, calledTools, generated) => {
      assistant = makeCourseQuestionAnswerer({ toolSelection });
      assistant.languageModel.reply(new LanguageModelError('unavailable'));

      const { value } = await assistant.sut.execute({
        courseId: assistant.courseId,
        question: QUESTION,
      });

      expect(value).toBeInstanceOf(AssistantUnavailableError);
      expect(value).toMatchObject({ reason: 'unavailable' });
      expect(assistant.languageModel.toolRequests).toHaveLength(calledTools);
      expect(assistant.languageModel.requests).toHaveLength(generated);
    },
  );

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

  it.each([
    'Com base nos dados do sistema, podemos inferir que houve 16 defesas em 2024.',
    'Com base nos dados do sistema, houve 16 defesas em 2024.',
    'Podemos inferir que houve 16 defesas em 2024.',
    'Houve 16 defesas em 2024.',
  ])('ATOL-01 writes the opening once when the model writes "%s"', async (text) => {
    assistant.languageModel.reply(PLAN, text);

    expect((await assistant.ask(QUESTION)).text).toBe(
      'Com base nos dados do sistema, podemos inferir que houve 16 defesas em 2024.',
    );
  });

  it.each([
    ['Com base nos dados de 2024, houve 16 defesas.', 'em 2024, houve 16 defesas.'],
    [
      'Com base nos dados de 2023 a 2024, houve 14 e 16 defesas.',
      'de 2023 a 2024, houve 14 e 16 defesas.',
    ],
  ])('ATOL-01 keeps the year of the opening "%s"', async (text, ending) => {
    assistant.languageModel.reply(PLAN, text);

    expect((await assistant.ask(QUESTION)).text).toBe(
      `Com base nos dados do sistema, podemos inferir que ${ending}`,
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

  const execute = async (question = QUESTION) => {
    const { value } = await assistant.sut.execute({
      courseId: assistant.courseId,
      question,
    });

    if (value instanceof Error) {
      throw value;
    }

    return value;
  };

  it('ATOL-11 asks the model for the calculation and redoes it', async () => {
    assistant.languageModel.reply(
      PLAN,
      'Houve 2 defesas a mais em 2024, um aumento de 14,3%.',
      {
        calculations: [
          { operation: 'difference', values: [16, 14] },
          { operation: 'percentage_change', values: [14, 16] },
          { operation: 'sum', values: [9, 9] },
        ],
      },
    );

    const { answer, writingFailure } = await execute();

    const request = assistant.languageModel.requests[1];
    expect(request.user).toContain('Numbers not in the data: 2, 14,3');
    expect(request.user).toContain('"tccDefenses_defesas":16');
    expect(writingFailure).toBeNull();
    expect(answer.text).toContain('houve 2 defesas a mais');
    expect(answer.consultedData.at(-1)).toEqual({
      label: 'Cálculos',
      period: 'Com os dados consultados',
      values: [
        { id: 'calculate:1', label: '16 − 14', value: '2' },
        {
          id: 'calculate:2',
          label: '(16 − 14) ÷ 14 × 100',
          value: '14,29%',
        },
      ],
    });
  });

  it('ATOL-11 does not ask for calculations when every number is in the data', async () => {
    assistant.languageModel.reply(PLAN, 'Houve 16 defesas em 2024.');

    await execute();

    expect(assistant.languageModel.requests).toHaveLength(1);
  });

  it.each([
    ['no calculation', { calculations: [] }],
    [
      'values that are not in the data',
      { calculations: [{ operation: 'sum', values: [1490, 10] }] },
    ],
  ])('ATOL-12 drops a text whose number has %s', async (_, reply) => {
    assistant.languageModel.reply(PLAN, 'Foram 1500 defesas em 2024.', reply);

    const { answer, writingFailure } = await execute(
      'O curso teve 1500 defesas em 2024?',
    );

    expect(writingFailure).toBe('rejected');
    expect(answer).toMatchObject({ status: 'answered', text: null });
    expect(answer.consultedData).toEqual([
      expect.objectContaining({ period: '2024' }),
      expect.objectContaining({ period: '2023' }),
    ]);
  });

  it.each(['', 'Metade dos alunos defendeu.'])(
    'ATOL-12 drops the text "%s" without asking again',
    async (text) => {
      assistant.languageModel.reply(PLAN, text);

      const { answer, writingFailure } = await execute();

      expect(writingFailure).toBe('rejected');
      expect(answer.text).toBeNull();
      expect(answer.consultedData).toHaveLength(2);
    },
  );

  it('ATOL-15 refuses the full name of a teacher without calling the model', async () => {
    assistant.repositories.teacherCourses.teacherCourses.push(
      makeTeacherCourse({
        courseId: assistant.courseId,
        teacher: makeTeacher({ name: 'José da Conceição' }),
      }),
    );

    const { answer } = await execute('O que JOSE DA CONCEICAO publicou?');

    expect(answer).toMatchObject({
      status: 'individual',
      text: 'O assistente só trata de dados agregados do curso, não de docentes individualmente.',
      consultedData: [],
    });
    expect(assistant.languageModel.requests).toEqual([]);
    expect(assistant.languageModel.writings).toEqual([]);
  });

  it('ATOL-16 lists the categories when the model chooses no tool', async () => {
    assistant.languageModel.reply({ calls: [] });

    const { answer } = await execute('Os laboratórios são bons?');

    expect(answer).toMatchObject({
      status: 'inconclusive',
      text: 'Não é possível chegar a uma conclusão com os dados do sistema.',
      consultedData: [],
      availableCategories: assistant.catalog.tools.map(({ label }) => label),
    });
    expect(answer.availableCategories).toContain('Trancamentos de matrícula');
    expect(assistant.languageModel.writings).toEqual([]);
  });

  it.each([
    ['fails', [new LanguageModelError('unavailable')], 'unavailable'],
    [
      'fails in the calculation',
      ['Foram 31 defesas.', new LanguageModelError('unavailable')],
      'unavailable',
    ],
    [
      'gives a calculation of another shape',
      ['Foram 31 defesas.', { sum: 31 }],
      'invalidJson',
    ],
  ])(
    'ATOL-19 keeps the data when the model %s',
    async (_, replies, reason) => {
      assistant.languageModel.reply(PLAN, ...replies);

      const { answer, writingFailure } = await execute();

      expect(writingFailure).toBe(reason);
      expect(answer).toMatchObject({ status: 'answered', text: null });
      expect(answer.consultedData).toHaveLength(2);
    },
  );

  it('ATOL-19 keeps the data when the text takes longer than the limit', async () => {
    vi.useFakeTimers();
    assistant.languageModel.reply(
      PLAN,
      ({ signal }: { signal: AbortSignal }) =>
        new Promise((_, reject) =>
          signal.addEventListener('abort', () =>
            reject(new LanguageModelError('timeout')),
          ),
        ),
    );

    const execution = execute();
    await vi.advanceTimersByTimeAsync(60_000);
    const { answer, writingFailure } = await execution;

    expect(writingFailure).toBe('timeout');
    expect(answer.text).toBeNull();
    expect(answer.consultedData).toHaveLength(2);
  });

  describe('INEP criteria', () => {
    const ABOUT_TCC = 'O TCC do curso atende ao INEP?';
    const CRITERION_PLAN = {
      calls: [{ tool: 'get_inep_criterion', indicator: '1.11' }],
    };
    const SAFE_TEXT = 'Em 2024 houve 16 defesas, e faltam dados sobre manuais.';

    it('ATOL-14 consults the related data the model did not ask for', async () => {
      assistant.languageModel.reply(CRITERION_PLAN, SAFE_TEXT);

      const { answer } = await execute(ABOUT_TCC);

      expect(answer.consultedData.map(({ period }) => period)).toEqual([
        '2024',
        '2023',
      ]);
      const [{ user }] = assistant.languageModel.writings;
      expect(user).toContain('"indicator":"1.11"');
      expect(user).toContain('institutional repository');
      expect(user).toContain('"tccDefenses_defesas":16');
    });

    it('ATOL-14 gives the state of each requirement', async () => {
      assistant.repositories.works.courseCompletionWorkData = [
        makeCourseCompletionWorkData({
          year: 2024,
          enrollments: 35,
          defenses: 0,
          abandonments: 9,
        }),
      ];
      assistant.languageModel.reply(
        CRITERION_PLAN,
        'Em 2024 houve 35 matrículas.',
      );

      const { answer } = await execute(ABOUT_TCC);

      expect(answer.requirements).toEqual([
        {
          text: 'TCC institucionalizado',
          status: 'evidence',
          valueIds: ['get_completion_work:2024:tccEnrollments_matriculas'],
        },
        {
          text: 'formas de apresentação',
          status: 'noEvidence',
          valueIds: ['get_completion_work:2024:tccDefenses_defesas'],
        },
        { text: 'carga horária', status: 'noData', valueIds: [] },
        { text: 'orientação e coordenação', status: 'noData', valueIds: [] },
        { text: 'manuais de apoio', status: 'noData', valueIds: [] },
        { text: 'repositório institucional', status: 'noData', valueIds: [] },
      ]);
      expect(answer.limitations).toContain(
        'O sistema não tem dados sobre: carga horária; orientação e coordenação; manuais de apoio; repositório institucional.',
      );
      const ids = answer.consultedData.flatMap(({ values }) =>
        values.map(({ id }) => id),
      );
      expect(ids).toEqual(
        expect.arrayContaining(
          answer.requirements.flatMap(({ valueIds }) => valueIds),
        ),
      );
    });

    it('ATOL-14 has no requirement when no criterion was consulted', async () => {
      assistant.languageModel.reply(PLAN, 'Houve 16 defesas em 2024.');

      expect((await execute()).answer.requirements).toEqual([]);
    });

    it('ATOL-14 keeps the filters of the related tool the model chose', async () => {
      assistant.languageModel.reply(
        {
          calls: [
            ...CRITERION_PLAN.calls,
            { tool: 'get_completion_work', yearFrom: 2023, yearTo: 2023 },
          ],
        },
        'Em 2023 houve 14 defesas.',
      );

      const { answer } = await execute(
        'O TCC atendia ao critério do INEP em 2023?',
      );

      expect(answer.consultedData.map(({ period }) => period)).toEqual([
        '2023',
      ]);
    });

    it.each([{ indicator: '9.9' }, {}])(
      'ATOL-20 is unavailable when the criterion does not exist: %j',
      async (indicator) => {
        assistant.languageModel.reply({
          calls: [{ tool: 'get_inep_criterion', ...indicator }],
        });

        await expect(execute(ABOUT_TCC)).rejects.toMatchObject({
          reason: 'invalidJson',
        });
      },
    );

    it('ATOL-13 asks for one rewrite of a text that gives a verdict', async () => {
      const claim = 'Sim, o TCC atende ao critério, com 16 defesas em 2024.';
      assistant.languageModel.reply(CRITERION_PLAN, claim, SAFE_TEXT);

      const { answer, writingFailure } = await execute(ABOUT_TCC);

      const rewrite = assistant.languageModel.writings[1];
      expect(rewrite.user).toContain('Rewrite the draft');
      expect(rewrite.user).toContain('o TCC atende ao critério');
      expect(writingFailure).toBeNull();
      expect(answer.text).toBe(
        'Com base nos dados do sistema, podemos inferir que em 2024 houve 16 defesas, e faltam dados sobre manuais.',
      );
    });

    it('ATOL-13 tells the rewrite which grade was calculated', async () => {
      const teacher = makeTeacherCourse({ courseId: assistant.courseId });
      const year = new Date().getFullYear();
      assistant.repositories.teacherCourses.teacherCourses.push(teacher);
      assistant.repositories.productions.teacherTechnicalScientificProductionsData.push(
        makeTeacherTechnicalScientificProductionsData({
          teacherId: teacher.teacherId,
          year,
          periodicals: 9,
          congress: 0,
          booksChapter: 0,
          programs: 0,
          abstracts: 0,
        }),
      );
      assistant.languageModel.reply(
        { calls: [{ tool: 'get_teacher_productions' }] },
        'O conceito é 5.',
        `O curso tem pelo menos o conceito 5 em ${year}.`,
      );

      const { answer } = await execute('Qual o conceito da produção docente?');

      expect(assistant.languageModel.writings[1].user).toContain(
        'must be written as "pelo menos o conceito 5"',
      );
      expect(answer.text).toContain('pelo menos o conceito 5');
    });

    it('ATOL-13 drops the text when the rewrite still gives a verdict', async () => {
      const claim = 'O TCC atende ao critério.';
      assistant.languageModel.reply(CRITERION_PLAN, claim, claim);

      const { answer, writingFailure } = await execute(ABOUT_TCC);

      expect(assistant.languageModel.writings).toHaveLength(2);
      expect(writingFailure).toBe('rejected');
      expect(answer.text).toBeNull();
      expect(answer.consultedData).toHaveLength(2);
    });

    it('ATOL-13 checks the numbers of the rewrite too', async () => {
      assistant.languageModel.reply(
        CRITERION_PLAN,
        'O TCC atende ao critério.',
        'Houve 99 defesas.',
        { calculations: [] },
      );

      expect((await execute(ABOUT_TCC)).writingFailure).toBe('rejected');
    });

    it('ATOL-13 checks the claim even when the model consulted no criterion', async () => {
      assistant.languageModel.reply(PLAN, 'O TCC atende bem.', SAFE_TEXT);

      await execute(ABOUT_TCC);

      expect(assistant.languageModel.writings).toHaveLength(2);
    });

    it('ATOL-13 lets a question about something else be answered with yes', async () => {
      assistant.languageModel.reply(PLAN, 'Sim, houve 16 defesas em 2024.');

      expect((await execute('Houve defesas em 2024?')).writingFailure).toBeNull();
      expect(assistant.languageModel.writings).toHaveLength(1);
    });
  });
});
