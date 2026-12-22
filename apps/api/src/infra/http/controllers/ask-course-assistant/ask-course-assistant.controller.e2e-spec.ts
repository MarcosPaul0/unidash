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
});
