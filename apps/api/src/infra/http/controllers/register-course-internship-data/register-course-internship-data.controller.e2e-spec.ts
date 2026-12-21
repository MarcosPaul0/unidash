import { AppModule } from '@/infra/app.module';
import { DatabaseModule } from '@/infra/database/database.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { createInternshipFixtures } from 'test/e2e/create-internship-fixtures';

describe('Register Course Internship Data (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let fixtures: Awaited<ReturnType<typeof createInternshipFixtures>>;
  let accessToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
    }).compile();

    app = moduleRef.createNestApplication();
    prisma = moduleRef.get(PrismaService);
    await app.init();

    fixtures = await createInternshipFixtures(prisma);
    accessToken = moduleRef
      .get(JwtService)
      .sign({ sub: fixtures.admin.id, userRole: 'admin' });
  });

  afterAll(() => app.close());

  async function register(matriculation: string, cnpj: object) {
    await fixtures.makeStudent(matriculation);

    const response = await request(app.getHttpServer())
      .post('/course-internship-data')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        courseId: fixtures.course.id,
        year: 2024,
        semester: 'first',
        studentMatriculation: matriculation,
        role: 'Analista',
        conclusionTimeInDays: 90,
        employmentType: 'internship',
        cityId: fixtures.city.id,
        advisorId: fixtures.advisor.userId,
        ...cnpj,
      });
    const saved = await prisma.courseInternshipData.findUnique({
      where: { studentMatriculation: matriculation },
    });

    return { response, saved };
  }

  test.each([
    ['2024000001', 'omitted', {}],
    ['2024000002', 'null', { enterpriseCnpj: null }],
  ])(
    'FIX-06 [POST] /course-internship-data saves a null CNPJ (%s, %s)',
    async (matriculation, _, cnpj) => {
      const { response, saved } = await register(matriculation, cnpj);

      expect(response.statusCode).toBe(201);
      expect(saved).toMatchObject({ role: 'Analista', enterpriseCnpj: null });
    },
  );

  test('FIX-06 [POST] /course-internship-data still saves an informed CNPJ', async () => {
    const { response, saved } = await register('2024000003', {
      enterpriseCnpj: '12345678000195',
    });

    expect(response.statusCode).toBe(201);
    expect(saved?.enterpriseCnpj).toBe('12345678000195');
  });

  test.each([
    ['2024000004', '1234567800019'],
    ['2024000005', '123456780001950'],
  ])(
    'FIX-15 [POST] /course-internship-data refuses a CNPJ without 14 characters (%s, %s)',
    async (matriculation, enterpriseCnpj) => {
      const { response, saved } = await register(matriculation, {
        enterpriseCnpj,
      });

      expect(response.statusCode).toBe(400);
      expect(saved).toBeNull();
    },
  );
});
