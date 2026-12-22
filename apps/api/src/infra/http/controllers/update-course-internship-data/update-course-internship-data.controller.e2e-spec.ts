import { AppModule } from '@/infra/app.module';
import { DatabaseModule } from '@/infra/database/database.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { createInternshipFixtures } from 'test/e2e/create-internship-fixtures';

const CNPJ = '12345678000195';

describe('Update Course Internship Data (E2E)', () => {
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

  async function edit(
    matriculation: string,
    currentCnpj: string | null,
    body: object,
  ) {
    const { id } = await fixtures.makeInternship(matriculation, currentCnpj);
    const response = await request(app.getHttpServer())
      .patch(`/course-internship-data/${id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send(body);
    const saved = await prisma.courseInternshipData.findUnique({
      where: { id },
    });

    return { status: response.statusCode, saved };
  }

  test('FIX-07 [PATCH] saves the other changes and keeps the CNPJ null', async () => {
    const { status, saved } = await edit('2024000001', null, {
      role: 'Gerente',
    });

    expect(status).toBe(200);
    expect(saved).toMatchObject({ role: 'Gerente', enterpriseCnpj: null });
  });

  test('FIX-07 [PATCH] keeps an existing CNPJ that is not in the request', async () => {
    const { saved } = await edit('2024000002', CNPJ, { role: 'Gerente' });

    expect(saved).toMatchObject({ role: 'Gerente', enterpriseCnpj: CNPJ });
  });

  test('FIX-07 [PATCH] saves the advisor with the id listed for the course teachers', async () => {
    const newAdvisor = await prisma.teacher.create({
      data: {
        user: {
          create: {
            name: 'Nova orientadora',
            email: 'nova-orientadora@example.com',
            password: 'hash',
            role: 'teacher',
          },
        },
      },
    });

    const { status, saved } = await edit('2024000005', null, {
      role: 'Gerente',
      advisorId: newAdvisor.userId,
    });

    expect(status).toBe(200);
    expect(saved).toMatchObject({
      role: 'Gerente',
      enterpriseCnpj: null,
      advisorId: newAdvisor.id,
    });
  });

  test('FIX-07 [GET] returns the advisor with the id listed for the course teachers', async () => {
    const { id } = await fixtures.makeInternship('2024000006', null);
    await prisma.teacherCourse.create({
      data: { courseId: fixtures.course.id, teacherId: fixtures.advisor.id },
    });

    const get = (url: string) =>
      request(app.getHttpServer())
        .get(url)
        .set('Authorization', `Bearer ${accessToken}`);
    const internship = await get(`/course-internship-data/by-id/${id}`);
    const teachers = await get(
      `/teacher-courses/by-course/${fixtures.course.id}`,
    );

    expect(internship.body.courseInternshipData.advisorId).toBe(
      teachers.body.teacherCourses[0].teacherId,
    );
  });

  test('FIX-14 [PATCH] clears the CNPJ when it is sent as null', async () => {
    const { status, saved } = await edit('2024000003', CNPJ, {
      enterpriseCnpj: null,
    });

    expect(status).toBe(200);
    expect(saved).toMatchObject({ role: 'Analista', enterpriseCnpj: null });
  });

  test('FIX-15 [PATCH] refuses a CNPJ without 14 characters', async () => {
    const { status, saved } = await edit('2024000004', CNPJ, {
      enterpriseCnpj: '123',
    });

    expect(status).toBe(400);
    expect(saved?.enterpriseCnpj).toBe(CNPJ);
  });
});
