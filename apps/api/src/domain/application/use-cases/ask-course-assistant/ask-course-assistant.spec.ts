import type { CourseAssistantAnswer } from '@repo/shared';
import { ResourceNotFoundError } from '@/core/errors/errors/resource-not-found-error';
import {
  LanguageModelError,
  LanguageModelRequest,
} from '@/domain/application/language-model/language-model';
import type { AssistantProgress } from '@/domain/application/use-cases/ask-course-assistant/ask-course-assistant';
import { AssistantUnavailableError } from '@/domain/application/use-cases/errors/assistant-unavailable-error';
import { makeCourseAssistant } from 'test/course-assistant/make-course-assistant';
import { writtenSlowly } from 'test/language-model/fake-language-model';

const NOTICE =
  'Inferência automática com base nos dados do sistema. Não é avaliação oficial do INEP.';
const INDIVIDUAL_MESSAGE =
  'O assistente só trata de dados agregados do curso, não de docentes individualmente.';
const PREFIX = 'Com base nos dados do sistema, podemos inferir que';

describe('Ask Course Assistant', () => {
  let assistant: ReturnType<typeof makeCourseAssistant>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
    assistant = makeCourseAssistant();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const fact = (
    answer: Awaited<ReturnType<typeof assistant.ask>>,
    id: string,
  ) => answer.facts.find((item) => item.id === id);

  function modelWrites(texto: string, fatos = ['corte']) {
    assistant.languageModel.reply({ tema: 'producao_docente' }, { texto, fatos });
  }

  it('ASST-01 answers with topic, text, facts with period, cited facts and limitations', async () => {
    assistant.addTeacher({ 2024: 10 });
    assistant.addTeacher({ 2024: 2 });
    modelWrites('1 dos 2 docentes ativos tem 9 ou mais produções.');

    const answer = await assistant.ask('Os professores publicam bastante?');

    expect(answer.status).toBe('answered');
    expect(answer.topic).toEqual({
      id: 'producao_docente',
      label: 'Produção docente',
      indicator: '2.16',
    });
    expect(answer.text).toBe(
      `${PREFIX} 1 dos 2 docentes ativos tem 9 ou mais produções.`,
    );
    expect(fact(answer, 'corte')).toEqual({
      id: 'corte',
      period: '2024 a 2026',
      text: '1 dos 2 docentes ativos têm 9 ou mais produções na janela de 2024 a 2026',
    });
    expect(fact(answer, 'total_2024')).toEqual({
      id: 'total_2024',
      period: '2024',
      text: 'Em 2024 os docentes ativos registraram 12 produções',
    });
    expect(answer.citedFactIds).toEqual(['corte']);
    expect(answer.limitations).toContain(
      'Faltam registros de produção em 2025 e 2026: o conceito pode ser maior.',
    );
  });

  it.each([
    ['o curso tem produção.', `${PREFIX} o curso tem produção.`],
    [`${PREFIX} o curso tem produção.`, `${PREFIX} o curso tem produção.`],
    [`${PREFIX}, o curso tem produção.`, `${PREFIX} o curso tem produção.`],
    ['O curso tem produção.', `${PREFIX} o curso tem produção.`],
    ['NDE e docentes atuam.', `${PREFIX} NDE e docentes atuam.`],
  ])('ASST-04 writes the opening once when the model says "%s"', async (written, expected) => {
    assistant.addTeacher({ 2024: 10 });
    modelWrites(written);

    expect((await assistant.ask('O curso produz?')).text).toBe(expected);
  });

  it('ASST-07 sends the non-official notice with the answer', async () => {
    assistant.addTeacher({ 2024: 10 });
    modelWrites('há produção.');

    expect((await assistant.ask('O curso produz?')).notice).toBe(NOTICE);
  });

  it.each([
    { totals: [9, 9, 0, 0], cut: '2 dos 4 docentes ativos têm 9', concept: 5 },
    { totals: [9, 8, 0, 0], cut: '2 dos 4 docentes ativos têm 7', concept: 4 },
    { totals: [7, 6, 0, 0], cut: '2 dos 4 docentes ativos têm 4', concept: 3 },
    { totals: [4, 3, 0, 0], cut: '2 dos 4 docentes ativos têm 1', concept: 2 },
    { totals: [9, 0, 0, 0], cut: '1 dos 4 docentes ativos têm 1', concept: 1 },
    { totals: [9, 9, 0, 0, 0], cut: '2 dos 5 docentes ativos têm 1', concept: 1 },
  ])('ASST-08 computes concept $concept from the totals $totals', async ({ totals, cut, concept }) => {
    // A soma de três anos completos evita o "pelo menos".
    totals.forEach((total) => assistant.addTeacher({ 2024: total, 2025: 0, 2026: 0 }));
    modelWrites('há produção.');

    const answer = await assistant.ask('Qual o conceito no 2.16?');

    expect(fact(answer, 'corte')?.text).toContain(cut);
    expect(fact(answer, 'conceito')?.text).toBe(
      `A produção registrada alcança o conceito ${concept} no indicador 2.16`,
    );
  });

  it('ASST-08 sums the current year and the two before it, and ignores 2023', async () => {
    assistant.addTeacher({ 2023: 50, 2024: 3, 2025: 3, 2026: 3 });
    modelWrites('há produção.');

    const answer = await assistant.ask('Qual o conceito no 2.16?');

    expect(fact(answer, 'corte')?.text).toBe(
      '1 dos 1 docentes ativos têm 9 ou mais produções na janela de 2024 a 2026',
    );
    expect(fact(answer, 'total_2023')).toBeUndefined();
  });

  it('ASST-08 counts active teachers without records and leaves inactive ones out', async () => {
    assistant.addTeacher({ 2024: 9, 2025: 0, 2026: 0 });
    assistant.addTeacher();
    assistant.addTeacher();
    assistant.addTeacher({ 2024: 30 }, { isActive: false });
    modelWrites('há produção.');

    const answer = await assistant.ask('Qual o conceito no 2.16?');

    expect(fact(answer, 'corte')?.text).toContain('1 dos 3 docentes ativos');
    expect(fact(answer, 'conceito')?.text).toContain('conceito 1');
    expect(fact(answer, 'total_2024')?.text).toContain('9 produções');
  });

  it('ASST-03 reports a missing course without calling the model', async () => {
    const result = await assistant.sut.execute({
      courseId: 'outro-curso',
      question: 'O curso produz?',
    });

    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(assistant.languageModel.requests).toEqual([]);
  });

  it('ASST-10 keeps names and e-mails of the database out of the prompts', async () => {
    assistant.addTeacher(
      { 2024: 10 },
      { name: 'Ana Prado', email: 'ana.prado@unifei.edu.br' },
    );
    modelWrites('há produção.');

    await assistant.ask('Os professores publicam bastante?');

    const prompts = JSON.stringify(assistant.languageModel.requests);
    expect(assistant.languageModel.requests).toHaveLength(2);
    expect(prompts).toContain('1 dos 1 docentes ativos');
    expect(prompts).not.toMatch(/Ana|Prado|unifei/);
  });

  it('ASST-10 masks e-mails and sequences of 6 or more digits typed in the question', async () => {
    assistant.addTeacher({ 2024: 10 });
    modelWrites('há produção.');

    await assistant.ask(
      'Sou jose@unifei.edu.br, matrícula 2019004321 e turma 12345: houve produção em 2024?',
    );

    assistant.languageModel.requests.forEach(({ user }) => {
      expect(user).toContain(
        'Sou [dado removido] matrícula [dado removido] e turma 12345: houve produção em 2024?',
      );
    });
    expect(assistant.languageModel.requests).toHaveLength(2);
  });

  it.each(['A Ana Conceição publica pouco?', 'ANA CONCEICAO, publica?'])(
    'ASST-12 refuses "%s", which names a teacher of the course, before the model',
    async (question) => {
      assistant.addTeacher({ 2024: 10 }, { name: 'Ana Conceição' });

      const answer = await assistant.ask(question);

      expect(answer).toMatchObject({
        status: 'individual',
        text: INDIVIDUAL_MESSAGE,
        facts: [],
      });
      expect(assistant.languageModel.requests).toEqual([]);
    },
  );

  it('ASST-12 refuses a question classified as individual without writing an answer', async () => {
    assistant.addTeacher({ 2024: 10 }, { name: 'Ana Conceição' });
    assistant.languageModel.reply({ tema: 'docente_individual' });

    const answer = await assistant.ask('Qual professor é o pior orientador?');

    expect(answer).toMatchObject({
      status: 'individual',
      text: INDIVIDUAL_MESSAGE,
      facts: [],
    });
    expect(assistant.languageModel.requests).toHaveLength(1);
  });

  it('ASST-12 still answers when a word only starts like a teacher name', async () => {
    assistant.addTeacher({ 2024: 10 }, { name: 'Ana' });
    modelWrites('há produção.');

    expect((await assistant.ask('Faça a análise da produção')).status).toBe(
      'answered',
    );
  });

  it.each([
    ['an invented number', 'há 77 docentes.', ['corte']],
    ['a number found only in a fact it does not cite', 'foram 10 produções.', ['corte']],
    ['a number found only in the question', 'são 1500 produções.', ['corte']],
    ['a number in words', 'há duzentas produções.', ['corte']],
    ['thirty in words', 'há trinta docentes com produção.', ['corte']],
    ['zero in words', 'há zero docentes com produção.', ['corte']],
    ['billions in words', 'há bilhões de produções.', ['corte']],
    ['a multiple in words', 'a produção é o dobro da esperada.', ['corte']],
    ['an unknown fact', 'há produção.', ['corte', 'inventado']],
    ['no fact at all', 'há produção.', []],
    ['another concept', 'corresponde a pelo menos o conceito 4.', ['conceito']],
    ['the concept without "pelo menos"', 'corresponde ao conceito 5.', ['conceito']],
    ['a concept without its value', 'atinge pelo menos o conceito máximo.', ['conceito']],
    ['an empty text', '  ', ['corte']],
  ])('ASST-09 discards a text with %s and keeps the facts', async (_, texto, fatos) => {
    assistant.addTeacher({ 2024: 10 });
    modelWrites(texto, fatos);

    const result = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso tem 1500 produções?',
    });

    expect(result.value).toMatchObject({
      writingFailure: 'rejected',
      answer: { status: 'answered', text: null, citedFactIds: [] },
    });
    const { answer } = result.value as { answer: CourseAssistantAnswer };
    expect(fact(answer, 'corte')?.text).toContain('1 dos 1 docentes ativos');
    expect(answer.limitations.length).toBeGreaterThan(0);
    expect(answer.notice).toBe(NOTICE);
  });

  it.each([
    ['1 dos 1 docentes ativos têm 9 ou mais produções de 2024 a 2026.', ['corte']],
    ['corresponde a pelo menos o conceito 5 do indicador 2.16.', ['conceito']],
    ['nota-se que há produção em um ano.', ['corte']],
    ['em 2024 houve 10 produções.', ['total_2024']],
  ])('ASST-09 keeps the supported text "%s"', async (texto, fatos) => {
    assistant.addTeacher({ 2024: 10 });
    modelWrites(texto, fatos);

    expect((await assistant.ask('O curso produz?')).text).toBe(
      `${PREFIX} ${texto}`,
    );
  });

  it.each([
    ['is offline', new LanguageModelError('unavailable'), 'unavailable'],
    ['returns invalid JSON', new LanguageModelError('invalidJson'), 'invalidJson'],
    ['returns another shape', { texto: 'há produção.' }, 'invalidJson'],
    ['returns nothing', null, 'invalidJson'],
  ])('ASST-11 returns facts and limitations when the model %s after the topic', async (_, reply, reason) => {
    assistant.addTeacher({ 2024: 10 });
    assistant.languageModel.reply({ tema: 'producao_docente' }, reply);

    const result = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
    });

    expect(result.value).toMatchObject({
      writingFailure: reason,
      answer: { status: 'answered', text: null, topic: { id: 'producao_docente' } },
    });
    const { answer } = result.value as { answer: CourseAssistantAnswer };
    expect(fact(answer, 'corte')?.text).toContain('1 dos 1 docentes ativos');
    expect(answer.limitations.length).toBeGreaterThan(0);
  });

  it('ASST-11 gives both calls a single limit of 60 seconds', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
    assistant.addTeacher({ 2024: 10 });
    assistant.languageModel.reply(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ tema: 'producao_docente' }), 40_000),
        ),
      hangUntilAborted,
    );
    const pending = assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
    });
    let settled = false;
    void pending.then(() => (settled = true));

    await vi.advanceTimersByTimeAsync(59_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect((await pending).value).toMatchObject({
      writingFailure: 'timeout',
      answer: { text: null, topic: { id: 'producao_docente' } },
    });
  });

  it.each([
    ['is offline', new LanguageModelError('unavailable'), 'unavailable'],
    ['answers a topic outside the list', { tema: 'futebol' }, 'invalidJson'],
    ['answers another shape', 'tcc', 'invalidJson'],
  ])('ASST-23 is unavailable when the model %s before the topic', async (_, reply, reason) => {
    assistant.addTeacher({ 2024: 10 });
    assistant.languageModel.reply(reply);

    const { value } = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
    });

    expect(value).toBeInstanceOf(AssistantUnavailableError);
    expect(value).toMatchObject({
      reason,
      message:
        'O assistente está indisponível no momento. Tente novamente em instantes.',
    });
  });

  it('ASST-23 is unavailable when the topic takes more than 60 seconds', async () => {
    vi.useFakeTimers();
    assistant.languageModel.reply(hangUntilAborted);
    const pending = assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
    });

    await vi.advanceTimersByTimeAsync(60_000);

    expect((await pending).value).toMatchObject({ reason: 'timeout' });
  });

  it('ASTR-05 reports topic, facts, requirements and limitations before the model writes', async () => {
    assistant.addTeacher({ 2024: 10 });
    const onProgress = vi.fn();
    assistant.languageModel.reply({ tema: 'producao_docente' }, () => {
      expect(onProgress).toHaveBeenCalledTimes(1);
      return { texto: 'há produção.', fatos: ['corte'] };
    });

    const { value } = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
      onProgress,
    });
    const { answer } = value as { answer: CourseAssistantAnswer };

    // ASTR-11: a resposta final só acrescenta o texto e os fatos citados.
    expect(answer.text).toBe(`${PREFIX} há produção.`);
    expect(onProgress.mock.calls).toEqual([
      [{ type: 'facts', answer: { ...answer, text: null, citedFactIds: [] } }],
    ]);
    expect(answer.facts.length).toBeGreaterThan(0);
    expect(answer.requirements.length).toBeGreaterThan(0);
    expect(answer.limitations.length).toBeGreaterThan(0);
  });

  it('ASTR-11 ends with the approved text, its opening and the cited facts', async () => {
    assistant.addTeacher({ 2024: 10 });
    modelWrites('em 2024 houve 10 produções.', ['total_2024']);

    expect(await assistant.ask('O curso produz?')).toMatchObject({
      text: `${PREFIX} em 2024 houve 10 produções.`,
      citedFactIds: ['total_2024'],
    });
  });

  async function textsShown(texto: string, fatos: string[]) {
    assistant.addTeacher({ 2024: 10 });
    assistant.languageModel.reply(
      { tema: 'producao_docente' },
      writtenSlowly({ texto, fatos }),
    );
    const events: AssistantProgress[] = [];
    const { value } = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
      onProgress: (event) => events.push(event),
    });

    return {
      texts: events.flatMap((event) =>
        event.type === 'text' ? [event.text.replace(`${PREFIX} `, '')] : [],
      ),
      result: value as {
        answer: CourseAssistantAnswer;
        writingFailure: string | null;
      },
    };
  }

  it.each([
    'em 2024 houve 10 produções no curso.',
    'Em 2024 houve 10 produções no curso.',
    `${PREFIX} em 2024 houve 10 produções no curso.`,
  ])('ASTR-06 shows "%s" growing by whole words, each once', async (texto) => {
    const { texts, result } = await textsShown(texto, ['total_2024']);

    expect(texts).toEqual([
      'em',
      'em 2024 houve',
      'em 2024 houve 10 produções',
      'em 2024 houve 10 produções no',
    ]);
    expect(result.answer.text).toBe(
      `${PREFIX} em 2024 houve 10 produções no curso.`,
    );
  });

  it.each([
    ['an invented number', 'há produção e 77 artigos no curso.', ['corte'], 'há produção e'],
    ['a number of a fact it does not cite', 'são 10 produções no curso.', ['corte'], 'são'],
    ['a number in words', 'há trinta docentes no curso.', ['corte'], 'há'],
    ['a multiple of a known number', 'são 10 mil produções no curso.', ['total_2024'], 'são'],
    ['another concept', 'alcança pelo menos o conceito 3 no curso.', ['conceito'], 'alcança pelo menos o'],
    ['the concept without "pelo menos"', 'alcança o conceito 5 no curso.', ['conceito'], 'alcança o'],
  ])('ASTR-07 never shows %s nor what follows it', async (_, texto, fatos, last) => {
    const { texts, result } = await textsShown(texto, fatos);

    expect(texts.at(-1)).toBe(last);
    // ASTR-08: reprovado, termina com os fatos e sem texto.
    expect(result).toMatchObject({
      writingFailure: 'rejected',
      answer: { text: null, citedFactIds: [] },
    });
    expect(result.answer.facts.length).toBeGreaterThan(0);
  });

  it('ASTR-07 shows the concept once its value confirms it', async () => {
    const { texts } = await textsShown(
      'alcança pelo menos o conceito 5 no curso.',
      ['conceito'],
    );

    expect(texts.slice(-2)).toEqual([
      'alcança pelo menos o',
      'alcança pelo menos o conceito 5 no',
    ]);
  });

  it('ASTR-07 shows nothing before the end when the facts are unknown', async () => {
    const { texts } = await textsShown('há produção no curso.', ['inventado']);

    expect(texts).toEqual([]);
  });

  it('ASTR-08 ends without text when the model stops in the middle', async () => {
    assistant.addTeacher({ 2024: 10 });
    assistant.languageModel.reply(
      { tema: 'producao_docente' },
      ({ onPartial }: LanguageModelRequest) => {
        onPartial?.('{"fatos":["corte"],"texto":"há produção no ');
        throw new LanguageModelError('timeout');
      },
    );
    const onProgress = vi.fn();

    const { value } = await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
      onProgress,
    });

    expect(onProgress).toHaveBeenLastCalledWith({
      type: 'text',
      text: `${PREFIX} há produção no`,
    });
    expect(value).toMatchObject({
      writingFailure: 'timeout',
      answer: { text: null, facts: [{ id: 'corte' }, {}, {}, {}] },
    });
  });

  it('ASTR-12 does not start writing for a user who left while the facts were read', async () => {
    assistant.addTeacher({ 2024: 10 });
    const user = new AbortController();
    assistant.languageModel.reply(
      () => {
        user.abort();
        return { tema: 'producao_docente' };
      },
      ({ signal }: LanguageModelRequest) => {
        expect(signal.aborted).toBe(true);
        throw new LanguageModelError('timeout');
      },
    );

    await assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
      signal: user.signal,
    });

    expect(assistant.languageModel.requests).toHaveLength(2);
  });

  it('ASTR-01 gives up exactly at the configured limit', async () => {
    vi.useFakeTimers();
    assistant = makeCourseAssistant({ timeLimitInMs: 5_000 });
    assistant.languageModel.reply(hangUntilAborted);
    const pending = assistant.sut.execute({
      courseId: assistant.courseId,
      question: 'O curso produz?',
    });
    let settled = false;
    void pending.then(() => (settled = true));

    await vi.advanceTimersByTimeAsync(4_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect((await pending).value).toMatchObject({ reason: 'timeout' });
  });
});

const hangUntilAborted = ({ signal }: LanguageModelRequest) =>
  new Promise((_, reject) =>
    signal.addEventListener('abort', () =>
      reject(new LanguageModelError('timeout')),
    ),
  );
