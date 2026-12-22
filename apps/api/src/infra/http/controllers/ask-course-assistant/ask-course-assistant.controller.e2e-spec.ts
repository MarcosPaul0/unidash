import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { LanguageModel } from '@/domain/application/language-model/language-model';
import { AppModule } from '@/infra/app.module';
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

  const ask = (
    question: unknown,
    { courseId = fixtures.course.id, user = fixtures.admin as { id: string; role: string } } = {},
  ) =>
    request(app.getHttpServer())
      .post(`/course-assistant/${courseId}/questions`)
      .set('Authorization', `Bearer ${tokenOf(user)}`)
      .send({ question });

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
  ])('ASST-02 answers %s with the expected status', async (_, question, status) => {
    languageModel.reply({ tema: 'docente_individual' });

    expect((await ask(question)).statusCode).toBe(status);
    expect(languageModel.requests).toHaveLength(status === 200 ? 1 : 0);
  });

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
});
