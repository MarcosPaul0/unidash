import { randomUUID } from 'node:crypto';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

/** Curso, cidade, orientador, alunos e um admin para os testes de estágio. */
export async function createInternshipFixtures(prisma: PrismaService) {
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
  const city = await prisma.city.create({
    data: { name: 'Itajubá', state: { create: { name: 'Minas Gerais' } } },
  });
  const advisor = await prisma.teacher.create({
    data: { user: { create: user('teacher', 'Orientador') } },
  });
  const admin = await prisma.user.create({ data: user('admin', 'Admin') });

  async function makeStudent(matriculation: string) {
    await prisma.student.create({
      data: {
        matriculation,
        course: { connect: { id: course.id } },
        user: { create: user('student', 'Aluno') },
      },
    });
  }

  function makeInternship(
    studentMatriculation: string,
    enterpriseCnpj: string | null,
  ) {
    return prisma.courseInternshipData.create({
      data: {
        year: 2024,
        semester: 'first',
        studentMatriculation,
        enterpriseCnpj,
        role: 'Analista',
        conclusionTimeInDays: 90,
        courseId: course.id,
        cityId: city.id,
        advisorId: advisor.id,
      },
    });
  }

  return { course, city, advisor, admin, makeStudent, makeInternship };
}
