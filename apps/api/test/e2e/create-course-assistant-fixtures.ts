import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

/** Curso com docentes e um usuário de cada perfil para os testes do assistente. */
export async function createCourseAssistantFixtures(prisma: PrismaService) {
  const user = (role: 'admin' | 'teacher' | 'student', name: string) => ({
    name,
    email: `${randomUUID()}@example.com`,
    password: 'hash',
    role,
    accountActivatedAt: new Date(),
  });

  const course = await prisma.course.create({
    data: { name: `Curso ${randomUUID().slice(0, 8)}` },
  });
  const admin = await prisma.user.create({ data: user('admin', 'Admin') });
  const student = await prisma.user.create({
    data: user('student', 'Aluno'),
  });

  async function makeTeacher(
    name: string,
    periodicalsByYear: Record<number, number> = {},
    { isActive = true, courseId = course.id } = {},
  ) {
    return prisma.teacher.create({
      data: {
        isActive,
        user: { create: user('teacher', name) },
        teacherCourse: { create: { courseId } },
        teacherTechnicalScientificProductionsData: {
          create: Object.entries(periodicalsByYear).map(([year, total]) => ({
            year: Number(year),
            periodicals: total,
          })),
        },
      },
      include: { user: true },
    });
  }

  return { course, admin, student, makeTeacher };
}
