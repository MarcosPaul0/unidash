import { readFileSync } from 'node:fs';
import { AppModule } from '@/infra/app.module';
import { DatabaseModule } from '@/infra/database/database.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { createInternshipFixtures } from 'test/e2e/create-internship-fixtures';

const MIGRATION =
  'prisma/migrations/20261221120000_make_internship_enterprise_cnpj_nullable/migration.sql';

describe('Find All Course Internship Data (E2E)', () => {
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

  const get = (path: string) =>
    request(app.getHttpServer())
      .get(path)
      .set('Authorization', `Bearer ${accessToken}`);

  test('FIX-04 [GET] /course-internship-data returns a null CNPJ in the list and by id', async () => {
    const internship = await fixtures.makeInternship('2024000001', null);

    const list = await get(`/course-internship-data/${fixtures.course.id}`);
    const byId = await get(`/course-internship-data/by-id/${internship.id}`);

    expect(list.statusCode).toBe(200);
    expect(list.body.courseInternshipData).toEqual([
      expect.objectContaining({ id: internship.id, enterpriseCnpj: null }),
    ]);
    expect(byId.statusCode).toBe(200);
    expect(byId.body.courseInternshipData).toMatchObject({
      id: internship.id,
      enterpriseCnpj: null,
    });
  });

  test('FIX-05 the migration clears every CNPJ and keeps the internships and their other fields', async () => {
    await fixtures.makeInternship('2024000002', '00000000000000');
    await fixtures.makeInternship('2024000003', '12345678000195');
    const orderBy = { studentMatriculation: 'asc' } as const;
    const before = await prisma.courseInternshipData.findMany({ orderBy });

    // A aplicação da migração sobre dados já existentes.
    await prisma.$executeRawUnsafe(
      'ALTER TABLE "courseInternshipData" DROP COLUMN "enterpriseCnpj"',
    );
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "courseInternshipData" ADD COLUMN "enterpriseCnpj" VARCHAR(14) NOT NULL DEFAULT '00000000000000'`,
    );
    for (const statement of readFileSync(MIGRATION, 'utf8').split(';')) {
      if (statement.trim()) await prisma.$executeRawUnsafe(statement);
    }

    const after = await prisma.courseInternshipData.findMany({ orderBy });
    expect(after.length).toBeGreaterThanOrEqual(2);
    expect(after).toEqual(
      before.map((internship) => ({ ...internship, enterpriseCnpj: null })),
    );
  });
});
