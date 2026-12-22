import { Injectable } from '@nestjs/common';
import { CourseStudentsData } from '@/domain/entities/course-students-data';
import { CourseStudentsDataRepository } from '../../repositories/course-students-data-repository';
import { CourseActiveStudentsDataRepository } from '../../repositories/course-active-students-data-repository';
import { TeacherCoursesRepository } from '../../repositories/teacher-courses-repository';
import type { TopicFact } from '../assistant-topic';
import { latestActiveStudents } from './active-students';
import { ratio, sumOf, yearFact } from './topic-facts';
import { type ExtraFactsContext, YearlyTopic } from './yearly-topic';

type Sources = { students: CourseStudentsData[] };

@Injectable()
export class VacanciesTopic extends YearlyTopic<Sources> {
  readonly id = 'vagas';
  readonly label = 'Vagas';
  readonly indicator = '1.20';
  readonly description =
    'indicador 1.20; vagas, inscritos no vestibular, concorrência, ingressantes';
  readonly criterion =
    'O número de vagas é fundamentado em estudos periódicos, quantitativos e qualitativos, e em pesquisas com a comunidade, que comprovam sua adequação ao corpo docente e à infraestrutura.';
  protected readonly requirements = [
    { text: 'adequação ao corpo docente', supportedBy: ['studentsPerTeacher'] },
    { text: 'estudos quantitativos e qualitativos', supportedBy: [] },
    { text: 'estudos periódicos', supportedBy: [] },
    { text: 'pesquisas com a comunidade acadêmica', supportedBy: [] },
    { text: 'adequação à infraestrutura', supportedBy: [] },
  ];
  protected readonly fixedLimitations = [
    'Procura alta não prova que existam estudos sobre o número de vagas.',
  ];

  constructor(
    private studentsRepository: CourseStudentsDataRepository,
    private activeStudentsRepository: CourseActiveStudentsDataRepository,
    private teacherCoursesRepository: TeacherCoursesRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    return {
      students: await this.studentsRepository.findForIndicators(courseId),
    };
  }

  protected factsOf(year: number, { students }: Sources): TopicFact[] {
    const vacancies = sumOf(students, (data) => data.vacancies);
    const subscribers = sumOf(students, (data) => data.subscribers);
    const entrants = sumOf(students, (data) => data.entrants);
    const facts = [
      yearFact(
        'vacancies',
        year,
        vacancies,
        `Em ${year} houve ${vacancies} vagas, ${subscribers} inscritos e ${entrants} ingressantes`,
      ),
    ];

    if (vacancies > 0) {
      facts.push(
        yearFact(
          'competition',
          year,
          subscribers,
          `Em ${year} houve ${ratio(subscribers, vacancies)} inscritos por vaga`,
        ),
      );
    }

    return facts;
  }

  protected async extraFacts({
    request: { courseId, askedYears },
  }: ExtraFactsContext<Sources>): Promise<TopicFact[]> {
    const [records, { teacherCourses }] = await Promise.all([
      this.activeStudentsRepository.findForIndicators(courseId),
      this.teacherCoursesRepository.findAllByCourseId(courseId),
    ]);
    const latest = latestActiveStudents(
      records.filter(
        (record) => askedYears.length === 0 || askedYears.includes(record.year),
      ),
    );
    const activeTeachers = teacherCourses.filter(
      ({ teacher }) => teacher.isActive,
    ).length;

    if (!latest || activeTeachers === 0) {
      return [];
    }

    return [
      yearFact(
        'studentsPerTeacher',
        latest.year,
        latest.total,
        `Em ${latest.year} havia ${latest.total} alunos ativos, ${ratio(latest.total, activeTeachers)} para cada um dos ${activeTeachers} docentes ativos hoje`,
      ),
    ];
  }
}
