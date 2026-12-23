import { makeCourseQuestionAnswerer } from 'test/course-assistant/make-course-question-answerer';
import { makeCourseActiveStudentsData } from 'test/factories/make-course-active-students-data';
import { ActiveStudentsByIngress } from '@/domain/entities/active-students-by-ingress';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { makeCourseCoordinationData } from 'test/factories/make-course-coordination-data';
import { makeCourseExtensionActivitiesData } from 'test/factories/make-course-extension-activities-data copy';
import { makeCourseExtensionComplementaryActivitiesData } from 'test/factories/make-course-extension-complementary-activities-data';
import { makeCourseInternshipData } from 'test/factories/make-course-internship-data';
import { makeCourseSearchComplementaryActivitiesData } from 'test/factories/make-course-search-complementary-activities-data';
import { makeCourseTeachingComplementaryActivitiesData } from 'test/factories/make-course-teaching-complementary-activities-data';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';
import { INEP_CRITERIA, resolveRequirements } from './inep-criteria';
import { ToolRunner } from './tool-runner';

const CURRENT_YEAR = 2026;

let assistant: ReturnType<typeof makeCourseQuestionAnswerer>;

const consult = async (indicator: string) =>
  resolveRequirements(
    await new ToolRunner(assistant.catalog).run(
      [{ tool: 'get_inep_criterion', indicator }],
      {
        question: 'O curso atende ao INEP?',
        courseId: assistant.courseId,
        currentYear: CURRENT_YEAR,
      },
    ),
  );

const textsWith = (
  { requirements }: Awaited<ReturnType<typeof consult>>,
  status: string,
) =>
  requirements
    .filter((requirement) => requirement.status === status)
    .map(({ text }) => text);

/** Um registro de cada categoria, com todo campo maior que zero. */
function fillCourse() {
  const { repositories } = assistant;
  const period = { courseId: assistant.courseId, year: 2025 };
  const { teacherCourses } = repositories.teacherCourses;

  teacherCourses.push(
    makeTeacherCourse({ courseId: assistant.courseId, teacherId: 'a' }),
  );
  repositories.activeStudents.courseActiveStudentsData.push(
    makeCourseActiveStudentsData({
      ...period,
      activeStudentsByIngress: [
        ActiveStudentsByIngress.create({
          ingressYear: 2020,
          numberOfStudents: 9,
        }),
      ],
    }),
  );
  repositories.internships.courseInternshipData.push(
    makeCourseInternshipData(period),
  );
  repositories.works.courseCompletionWorkData.push(
    makeCourseCompletionWorkData({ ...period, enrollments: 9, defenses: 9 }),
  );
  repositories.teaching.courseTeachingComplementaryActivitiesData.push(
    makeCourseTeachingComplementaryActivitiesData({
      ...period,
      subjectMonitoring: 9,
      sponsorshipOfNewStudents: 9,
    }),
  );
  repositories.research.courseSearchComplementaryActivitiesData.push(
    makeCourseSearchComplementaryActivitiesData(period),
  );
  repositories.extensionComplementary.courseExtensionComplementaryActivitiesData.push(
    makeCourseExtensionComplementaryActivitiesData({
      ...period,
      studentRepresentation: 9,
    }),
  );
  repositories.extension.courseExtensionActivitiesData.push(
    makeCourseExtensionActivitiesData(period),
  );
  repositories.coordination.courseCoordinationData.push(
    makeCourseCoordinationData({
      ...period,
      servicesRequestsBySystem: 9,
      meetingsByNde: 9,
      meetingsByBoardOfDirectors: 9,
      meetingsByCourseCouncil: 9,
    }),
  );
  repositories.productions.teacherTechnicalScientificProductionsData.push(
    makeTeacherTechnicalScientificProductionsData({
      teacherId: teacherCourses[0].teacherId,
      year: 2025,
      periodicals: 9,
    }),
  );
}

describe('INEP criteria', () => {
  beforeEach(() => {
    assistant = makeCourseQuestionAnswerer();
  });

  it.each([
    ['1.7', ['estágio institucionalizado', 'relação entre orientadores e alunos']],
    [
      '1.10',
      [
        'atividades complementares institucionalizadas',
        'diversidade de atividades',
      ],
    ],
    ['1.11', ['TCC institucionalizado', 'formas de apresentação']],
    [
      '1.12',
      [
        'monitoria',
        'acolhimento e permanência',
        'centros acadêmicos ou intercâmbios',
      ],
    ],
    ['1.20', ['adequação ao corpo docente']],
    ['2.1', ['atuação do NDE no acompanhamento do PPC']],
    [
      '2.3',
      [
        'atendimento à demanda',
        'representatividade nos colegiados superiores',
        'plano de ação documentado',
      ],
    ],
    [
      '2.12',
      ['colegiado institucionalizado', 'reuniões periódicas do colegiado'],
    ],
    [
      '2.16',
      ['pelo menos metade dos docentes com produção nos últimos 3 anos'],
    ],
  ])(
    'ATOL-14 finds in the related data the evidence of %s',
    async (indicator, texts) => {
      fillCourse();

      const filled = await consult(indicator);
      const total = INEP_CRITERIA.find(
        (criterion) => criterion.indicator === indicator,
      )!.requirements.length;

      expect(textsWith(filled, 'evidence')).toEqual(texts);
      expect(textsWith(filled, 'noData')).toHaveLength(total - texts.length);
    },
  );

  it('ATOL-14 covers every criterion the assistant had', () => {
    expect(INEP_CRITERIA.map(({ indicator }) => indicator)).toEqual([
      ...['1.7', '1.10', '1.11', '1.12', '1.20'],
      ...['2.1', '2.3', '2.12', '2.16'],
    ]);
  });

  it.each(INEP_CRITERIA.map(({ indicator }) => indicator))(
    'ATOL-14 says there is no data for %s in a course without records',
    async (indicator) => {
      const { requirements } = await consult(indicator);

      expect(new Set(requirements.map(({ status }) => status))).toEqual(
        new Set(['noData']),
      );
    },
  );

  it('ATOL-14 does not take less than half of the teachers as evidence', async () => {
    fillCourse();
    ['b', 'c'].forEach((teacherId) =>
      assistant.repositories.teacherCourses.teacherCourses.push(
        makeTeacherCourse({ courseId: assistant.courseId, teacherId }),
      ),
    );

    const [requirement] = (await consult('2.16')).requirements;

    expect(requirement.status).toBe('noEvidence');
  });

  it('ATOL-09 writes the criteria in English for the model', () => {
    INEP_CRITERIA.forEach(({ subject, text, requirements }) => {
      const english = [
        subject,
        text,
        ...requirements.map(({ textInEnglish }) => textInEnglish),
      ].join(' ');

      expect(english.replace(/\([^)]*\)/g, '')).not.toMatch(/[à-ü]/i);
    });
  });
});
