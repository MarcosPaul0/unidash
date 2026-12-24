import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { toModelJson } from '@/domain/application/assistant-tools/tool-result';
import { AppModule } from '@/infra/app.module';
import { DatabaseModule } from '@/infra/database/database.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { createCourseAssistantFixtures } from 'test/e2e/create-course-assistant-fixtures';

const YEAR = 2025;

describe('Assistant tools (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
    }).compile();

    app = moduleRef.createNestApplication();
    prisma = moduleRef.get(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  /** Um curso com um registro de cada categoria, todos com o mesmo número. */
  async function createCourse(amount: number) {
    const { course, student, makeTeacher } =
      await createCourseAssistantFixtures(prisma);
    const teacher = await makeTeacher('Docente Secreto', { [YEAR]: amount });
    const city = await prisma.city.create({
      data: {
        name: 'Cidade',
        state: { create: { name: `Estado ${randomUUID().slice(0, 8)}` } },
      },
    });
    const period = { courseId: course.id, year: YEAR };
    const matriculation = () => randomUUID().slice(0, 8);

    await prisma.courseActiveStudentsData.create({
      data: {
        ...period,
        activeStudentsByIngress: {
          create: { ingressYear: 2020, numberOfStudents: amount },
        },
      },
    });
    await prisma.courseDepartureData.create({
      data: { ...period, completed: amount },
    });
    await prisma.courseRegistrationLockData.create({
      data: { ...period, workload: amount },
    });
    await prisma.courseStudentsData.create({
      data: { ...period, vacancies: amount },
    });
    await prisma.courseCompletionWorkData.create({
      data: { ...period, defenses: amount },
    });
    await prisma.courseInternshipData.create({
      data: {
        ...period,
        conclusionTimeInDays: amount,
        studentMatriculation: matriculation(),
        role: 'Dev',
        advisorId: teacher.id,
        cityId: city.id,
      },
    });
    await prisma.courseTeachingComplementaryActivitiesData.create({
      data: { ...period, subjectMonitoring: amount },
    });
    await prisma.courseCoordinationData.create({
      data: {
        ...period,
        meetingsByNde: amount,
        academicActionPlans: 'Plano Secreto',
      },
    });
    await prisma.teacherResearchAndExtensionProjectsData.create({
      data: { teacherId: teacher.id, year: YEAR, researchProjects: amount },
    });
    await prisma.courseTeacherWorkloadData.create({
      data: { ...period, teacherId: teacher.id, workloadInHours: amount },
    });
    await prisma.studentIncomingData.create({
      data: {
        year: YEAR,
        workExpectation: 'undecided',
        currentEducation: 'none',
        // O nível distingue os cursos, que têm uma resposta cada.
        englishProficiencyLevel: amount === 11 ? 'low' : 'fluent',
        nocturnalPreference: true,
        knowRelatedCourseDifference: true,
        readPedagogicalProject: true,
        city: { connect: { id: city.id } },
        student: {
          create: {
            matriculation: matriculation(),
            userId: student.id,
            courseId: course.id,
          },
        },
      },
    });

    return course.id;
  }

  test('ATOL-03, ATOL-07 and ATOL-08 every tool reads its own course from the database', async () => {
    const courseIds = [await createCourse(11), await createCourse(22)];
    const tools = app
      .get(AssistantToolCatalog, { strict: false })
      .tools.filter(({ indicators }) => !indicators);

    const read = async (courseId: string) =>
      Object.fromEntries(
        await Promise.all(
          tools.map(async (tool) => {
            const result = await tool.run({
              courseId,
              filters: {},
              groupBy: 'year',
              currentYear: YEAR,
              includePeriodTotal: false,
            });
            const json = toModelJson(result);
            expect(json).not.toContain('Secreto');

            return [tool.name, JSON.parse(json).records];
          }),
        ),
      );

    const expected = (amount: number) => ({
      get_active_students: { totalActiveStudents_alunosAtivos: amount },
      get_departures: { graduates_formados: amount },
      get_registration_locks: { totalLocks_trancamentos: amount },
      get_admissions: { vacancies_vagas: amount },
      get_completion_work: { tccDefenses_defesas: amount },
      get_internships: {
        internships_estagios: 1,
        averageDurationInDays_duracaoMedia: amount,
      },
      get_student_activities: {
        teaching_ensino: expect.objectContaining({
          tutoring_monitoria: amount,
        }),
      },
      get_coordination: {
        ndeMeetings: amount,
        hasActionPlan_planoDeAcao: true,
      },
      get_teacher_productions: { totalProductions_producoes: amount },
      get_teacher_projects: { researchProjects_pesquisa: amount },
      get_teacher_workload: { totalHours_cargaHoraria: amount },
      get_incoming_student_profile: {
        surveyAnswers_questionarios: 1,
        englishLevel: {
          low_baixo: amount === 11 ? 1 : 0,
          intermediate_intermediario: 0,
          fluent_fluente: amount === 11 ? 0 : 1,
        },
      },
    });

    for (const [index, amount] of [11, 22].entries()) {
      expect(await read(courseIds[index])).toEqual(
        Object.fromEntries(
          Object.entries(expected(amount)).map(([name, values]) => [
            name,
            [expect.objectContaining({ year: YEAR, ...values })],
          ]),
        ),
      );
    }
  });
});
