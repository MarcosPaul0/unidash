import { randomUUID } from 'node:crypto';
import type { ServerResponse } from 'node:http';
import { INestApplication, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import type { CourseAssistantEvent } from '@repo/shared';
import request from 'supertest';
import {
  LanguageModel,
  LanguageModelError,
  LanguageModelRequest,
} from '@/domain/application/language-model/language-model';
import { AppModule } from '@/infra/app.module';
import { JwtStrategy } from '@/infra/auth/jwt.strategy';
import { DatabaseModule } from '@/infra/database/database.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { createCourseAssistantFixtures } from 'test/e2e/create-course-assistant-fixtures';
import { FakeLanguageModel } from 'test/language-model/fake-language-model';

const YEAR = new Date().getFullYear();

describe('Ask Course Assistant (E2E)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let languageModel: FakeLanguageModel;
  let fixtures: Awaited<ReturnType<typeof createCourseAssistantFixtures>>;

  beforeEach(async () => {
    languageModel = new FakeLanguageModel();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
    })
      .overrideProvider(LanguageModel)
      .useValue(languageModel)
      .compile();

    app = moduleRef.createNestApplication();
    jwt = moduleRef.get(JwtService);
    fixtures = await createCourseAssistantFixtures(
      moduleRef.get(PrismaService),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const tokenOf = (user: { id: string; role: string }) =>
    jwt.sign({ sub: user.id, userRole: user.role });

  const readEvents = (
    response: NodeJS.ReadableStream,
    done: (error: null, events: CourseAssistantEvent[]) => void,
  ) => {
    let content = '';
    response.setEncoding('utf8');
    response.on('data', (chunk) => (content += chunk));
    response.on('end', () =>
      done(null, content.trim().split('\n').map((line) => JSON.parse(line))),
    );
  };

  const askForEvents = (
    question: unknown,
    {
      courseId = fixtures.course.id,
      user = fixtures.admin as { id: string; role: string },
    } = {},
  ) =>
    request(app.getHttpServer())
      .post(`/course-assistant/${courseId}/questions`)
      .set('Authorization', `Bearer ${tokenOf(user)}`)
      .send({ question })
      .buffer(true)
      .parse(readEvents as never);

  /** A resposta completa é a última linha; um erro vem em uma linha só. */
  const ask = async (...args: Parameters<typeof askForEvents>) => {
    const response = await askForEvents(...args);
    const last = response.body.at(-1);
    response.body = last.type === 'answer' ? last.answer : last;

    return response;
  };

  test('ASTR-05 sends the facts before the model writes, and the whole answer last', async () => {
    await fixtures.makeTeacher('Ana Prado', { [YEAR]: 9 });
    const release = Promise.withResolvers<unknown>();
    languageModel.reply({ tema: 'producao_docente' }, () => release.promise);
    await app.listen(0);

    const response = await fetch(
      `${await app.getUrl()}/course-assistant/${fixtures.course.id}/questions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenOf(fixtures.admin)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: 'O curso produz?' }),
      },
    );
    const reader = response.body!.getReader();
    const readLine = async () =>
      JSON.parse(new TextDecoder().decode((await reader.read()).value));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('x-ndjson');
    const first = await readLine();
    expect(first).toMatchObject({
      type: 'facts',
      answer: { status: 'answered', text: null, citedFactIds: [] },
    });

    release.resolve({ texto: 'há produção.', fatos: ['corte'] });

    expect(await readLine()).toEqual({
      type: 'answer',
      answer: {
        ...first.answer,
        text: 'Com base nos dados do sistema, podemos inferir que há produção.',
        citedFactIds: ['corte'],
      },
    });
    expect((await reader.read()).done).toBe(true);
  });

  test.each([
    ['while the topic is identified', 1],
    ['while the text is written', 2],
  ])(
    'ASTR-12 stops the model when the user leaves %s',
    async (_, runningCall) => {
      const warn = vi
        .spyOn(Logger.prototype, 'warn')
        .mockImplementation(() => {});
      await fixtures.makeTeacher('Ana Prado', { [YEAR]: 9 });
      const untilAborted = ({ signal }: LanguageModelRequest) =>
        new Promise((_, reject) =>
          signal.addEventListener('abort', () =>
            reject(new LanguageModelError('timeout')),
          ),
        );
      languageModel.reply(
        ...(runningCall === 2 ? [{ tema: 'producao_docente' }] : []),
        untilAborted,
      );
      await app.listen(0);
      const user = new AbortController();
      const pending = fetch(
        `${await app.getUrl()}/course-assistant/${fixtures.course.id}/questions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenOf(fixtures.admin)}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ question: 'O curso produz?' }),
          signal: user.signal,
        },
      ).catch(() => {});
      await vi.waitFor(() =>
        expect(languageModel.requests).toHaveLength(runningCall),
      );
      expect(languageModel.requests.at(-1)!.signal.aborted).toBe(false);

      user.abort();

      await vi.waitFor(() =>
        expect(languageModel.requests.at(-1)!.signal.aborted).toBe(true),
      );
      await pending;
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    },
  );

  test('ASTR-12 does not call the model for a user who left during the authentication', async () => {
    const users = app.get(JwtStrategy, { strict: false }).usersRepository;
    const findById = users.findById.bind(users);
    const user = new AbortController();
    const left = Promise.withResolvers<void>();
    app
      .getHttpServer()
      .on('request', (_: unknown, response: ServerResponse) =>
        response.on('close', () => left.resolve()),
      );
    const lookup = vi.spyOn(users, 'findById').mockImplementation(async (id) => {
      user.abort();
      await left.promise;
      return findById(id);
    });
    languageModel.reply({ tema: 'docente_individual' });
    await app.listen(0);

    await fetch(
      `${await app.getUrl()}/course-assistant/${fixtures.course.id}/questions`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenOf(fixtures.admin)}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question: 'O curso produz?' }),
        signal: user.signal,
      },
    ).catch(() => {});
    await left.promise;
    await vi.waitFor(() =>
      expect(lookup.mock.settledResults[0]?.type).toBe('fulfilled'),
    );
    // Tempo de sobra para o controller chamar o modelo, se fosse chamar.
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(languageModel.requests).toEqual([]);
    lookup.mockRestore();
  });

  test('ASTR-09 answers 503 in JSON when the model fails before the topic', async () => {
    languageModel.reply(new LanguageModelError('timeout'));

    const response = await askForEvents('O curso produz?');

    expect(response.statusCode).toBe(503);
    expect(response.get('Content-Type')).toContain('application/json');
    expect(response.body).toEqual([
      expect.objectContaining({
        message:
          'O assistente está indisponível no momento. Tente novamente em instantes.',
      }),
    ]);
  });

  test.each(['docente_individual', 'nenhum', 'tcc'])(
    'ASTR-10 sends the answer at once for %s, which needs no writing',
    async (tema) => {
      languageModel.reply({ tema });

      const { body } = await askForEvents('O curso produz?');

      expect(body.map((event: CourseAssistantEvent) => event.type)).toEqual([
        'answer',
      ]);
    },
  );

  test('ASST-01 answers from the stored productions of the course only', async () => {
    const otherCourse = await createCourseAssistantFixtures(
      app.get(PrismaService),
    );
    await fixtures.makeTeacher('Ana Prado', { [YEAR]: 9 });
    await fixtures.makeTeacher('Beto Lima', { [YEAR]: 1 });
    await otherCourse.makeTeacher('Caio Reis', { [YEAR]: 40 });
    languageModel.reply(
      { tema: 'producao_docente' },
      { texto: 'há produção docente.', fatos: ['corte'] },
    );

    const response = await ask('Os professores publicam bastante?');

    expect(response.statusCode).toBe(200);
    expect(response.body).toMatchObject({
      status: 'answered',
      text: 'Com base nos dados do sistema, podemos inferir que há produção docente.',
      citedFactIds: ['corte'],
      topic: { id: 'producao_docente', indicator: '2.16' },
    });
    expect(response.body.facts).toEqual(
      expect.arrayContaining([
        {
          id: 'corte',
          period: `${YEAR - 2} a ${YEAR}`,
          text: `1 dos 2 docentes ativos têm 9 ou mais produções na janela de ${YEAR - 2} a ${YEAR}`,
        },
        {
          id: `total_${YEAR}`,
          period: String(YEAR),
          text: `Em ${YEAR} os docentes ativos registraram 10 produções`,
        },
      ]),
    );
  });

  test.each([
    ['2 characters', 'ab', 400],
    ['blank spaces around 2 characters', '  ab  ', 400],
    ['501 characters', 'a'.repeat(501), 400],
    ['no question', undefined, 400],
    ['a number', 12345, 400],
    ['3 characters', 'abc', 200],
    ['500 characters', 'a'.repeat(500), 200],
  ])(
    'ASST-02 answers %s with the expected status',
    async (_, question, status) => {
      languageModel.reply({ tema: 'docente_individual' });

      expect((await ask(question)).statusCode).toBe(status);
      expect(languageModel.requests).toHaveLength(status === 200 ? 1 : 0);
    },
  );

  test('ASST-03 answers 404 for a course that does not exist, without calling the model', async () => {
    const response = await ask('O curso produz?', { courseId: randomUUID() });

    expect(response.statusCode).toBe(404);
    expect(languageModel.requests).toEqual([]);
  });

  test('ASST-13 refuses a request without a valid session', async () => {
    const send = () =>
      request(app.getHttpServer())
        .post(`/course-assistant/${fixtures.course.id}/questions`)
        .send({ question: 'O curso produz?' });

    expect((await send()).statusCode).toBe(401);
    expect(
      (await send().set('Authorization', 'Bearer invalido')).statusCode,
    ).toBe(401);
    expect(languageModel.requests).toEqual([]);
  });

  test('ASST-13 accepts a user of any role', async () => {
    const teacher = await fixtures.makeTeacher('Ana Prado');

    for (const user of [fixtures.admin, fixtures.student, teacher.user]) {
      languageModel.reply({ tema: 'docente_individual' });
      expect((await ask('O curso produz?', { user })).statusCode).toBe(200);
    }
  });

  test('ASST-21 leaves no trace of question or answer in the database or in the log', async () => {
    const prisma = app.get(PrismaService);
    const written: string[] = [];
    const capture = (chunk: unknown) => {
      written.push(String(chunk));
      return true;
    };
    const spies = [
      vi.spyOn(process.stdout, 'write').mockImplementation(capture),
      vi.spyOn(process.stderr, 'write').mockImplementation(capture),
      ...(['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
        vi.spyOn(console, method).mockImplementation(capture),
      ),
    ];
    await fixtures.makeTeacher('Ana Prado', { [YEAR]: 9 });
    languageModel.reply(
      { tema: 'producao_docente' },
      { texto: 'há zebrazul.', fatos: ['corte'] },
    );

    const response = await ask('Existe abacatexto na produção?');
    spies.forEach((spy) => spy.mockRestore());

    expect(response.body.text).toContain('zebrazul');
    expect(written.join('\n')).not.toMatch(/abacatexto|zebrazul/);

    const tables = await prisma.$queryRaw<{ name: string }[]>`
      SELECT table_name::text AS name FROM information_schema.tables
      WHERE table_schema = current_schema()`;
    expect(tables.length).toBeGreaterThan(20);

    for (const { name } of tables) {
      const rows = await prisma.$queryRawUnsafe<unknown[]>(
        `SELECT 1 FROM "${name}" AS t WHERE t::text ~ 'abacatexto|zebrazul'`,
      );
      expect(rows).toEqual([]);
    }
  });

  test('ASST-11 answers 200 with the facts when the model fails after the topic', async () => {
    await fixtures.makeTeacher('Ana Prado', { [YEAR]: 9 });
    languageModel.reply(
      { tema: 'producao_docente' },
      new LanguageModelError('unavailable'),
    );

    const response = await ask('O curso produz?');

    expect(response.statusCode).toBe(200);
    expect(response.body.text).toBeNull();
    expect(response.body.facts[0].text).toContain('1 dos 1 docentes ativos');
    expect(response.body).not.toHaveProperty('writingFailure');
  });

  test('ASST-23 answers 503 with a message when the model fails before the topic', async () => {
    languageModel.reply(new LanguageModelError('unavailable'));

    const response = await ask('O curso produz?');

    expect(response.statusCode).toBe(503);
    expect(response.body.message).toBe(
      'O assistente está indisponível no momento. Tente novamente em instantes.',
    );
  });

  test('ASST-21 logs only the reason of a failure', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    await fixtures.makeTeacher('Ana Prado', { [YEAR]: 9 });
    languageModel.reply(
      { tema: 'producao_docente' },
      { texto: 'há 777 zebrazul.', fatos: ['corte'] },
      new LanguageModelError('timeout'),
    );

    await ask('Existe abacatexto na produção?');
    await ask('Existe abacatexto na produção?');

    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      'Resposta sem o texto do modelo: rejected',
      'Modelo indisponível: timeout',
    ]);
    warn.mockRestore();
  });

  test('ASST-06 and ASST-20 answer an unknown topic with the ten topics of the API', async () => {
    languageModel.reply({ tema: 'nenhum' });

    const { body } = await ask('Os laboratórios são bons?');

    expect(body.status).toBe('unknownTopic');
    expect(new Set(body.availableTopics)).toEqual(
      new Set([
        'Estágio',
        'Atividades complementares',
        'Trabalho de conclusão de curso',
        'Apoio ao discente',
        'Vagas',
        'NDE e colegiado',
        'Coordenação do curso',
        'Produção docente',
        'Evasão e formados',
        'Perfil do ingressante',
      ]),
    );
  });

  test('ASST-20 reads every topic from the database, without mixing courses', async () => {
    const prisma = app.get(PrismaService);
    const other = await createCourseAssistantFixtures(prisma);
    await prisma.courseCompletionWorkData.createMany({
      data: [
        {
          courseId: fixtures.course.id,
          year: 2024,
          enrollments: 35,
          defenses: 16,
        },
        {
          courseId: other.course.id,
          year: 2024,
          enrollments: 99,
          defenses: 99,
        },
      ],
    });
    const topicsWithoutRecords = [
      'estagio',
      'atividades_complementares',
      'apoio_discente',
      'vagas',
      'nde_colegiado',
      'coordenacao',
      'producao_docente',
      'evasao_formados',
      'perfil_ingressante',
    ];

    for (const tema of topicsWithoutRecords) {
      languageModel.reply({ tema });
      expect((await ask('Pergunta?')).body).toMatchObject({
        status: 'inconclusive',
        topic: { id: tema },
      });
    }

    languageModel.reply(
      { tema: 'tcc' },
      { texto: 'em 2024 houve 16 defesas.', fatos: ['defenses_2024'] },
    );
    const { body } = await ask('Quantas defesas?');
    expect(body.text).toContain('em 2024 houve 16 defesas.');
    expect(body.facts[0].text).toBe('Em 2024 houve 35 matrículas em TCC');
  });

  test('ASST-14 refuses the 11th question of a user in a minute, and only that user', async () => {
    const teacher = await fixtures.makeTeacher('Ana Prado');
    const other = await createCourseAssistantFixtures(app.get(PrismaService));
    const individual = { tema: 'docente_individual' };
    languageModel.reply(...Array(11).fill(individual));

    // O limite soma as perguntas de todos os cursos.
    for (let sent = 0; sent < 10; sent++) {
      const courseId = sent % 2 ? fixtures.course.id : other.course.id;
      expect((await ask('O curso produz?', { courseId })).statusCode).toBe(200);
    }

    const refused = await ask('O curso produz?');
    expect(refused.statusCode).toBe(429);
    expect(Number(refused.get('Retry-After'))).toBeGreaterThan(0);
    expect(Number(refused.get('Retry-After'))).toBeLessThanOrEqual(60);
    expect(languageModel.requests).toHaveLength(10);

    expect(
      (await ask('O curso produz?', { user: teacher.user })).statusCode,
    ).toBe(200);
  });

  test('ASST-14 accepts the user again after a minute', async () => {
    vi.useFakeTimers({
      toFake: ['Date', 'setTimeout', 'clearTimeout'],
      shouldAdvanceTime: true,
    });
    languageModel.reply(...Array(11).fill({ tema: 'docente_individual' }));

    try {
      for (let sent = 0; sent < 10; sent++) {
        await ask('O curso produz?');
      }
      expect((await ask('O curso produz?')).statusCode).toBe(429);

      await vi.advanceTimersByTimeAsync(60_000);

      expect((await ask('O curso produz?')).statusCode).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });
});
