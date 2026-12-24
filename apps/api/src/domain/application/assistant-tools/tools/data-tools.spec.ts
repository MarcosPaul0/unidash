import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { ActiveStudentsByIngress } from '@/domain/entities/active-students-by-ingress';
import { StudentCourseChoiceReasonData } from '@/domain/entities/student-course-choice-reason-data';
import { StudentHobbyOrHabitData } from '@/domain/entities/student-hobby-or-habit-data';
import { makeCourseQuestionAnswerer } from 'test/course-assistant/make-course-question-answerer';
import { makeCourseActiveStudentsData } from 'test/factories/make-course-active-students-data';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { makeCourseCoordinationData } from 'test/factories/make-course-coordination-data';
import { makeCourseDepartureData } from 'test/factories/make-course-departure-data';
import { makeCourseInternshipData } from 'test/factories/make-course-internship-data';
import { makeCourseRegistrationLockData } from 'test/factories/make-course-registration-lock-data';
import { makeCourseSearchComplementaryActivitiesData } from 'test/factories/make-course-search-complementary-activities-data';
import { makeCourseStudentsData } from 'test/factories/make-course-students-data';
import { makeCourseTeacherWorkloadData } from 'test/factories/make-course-teacher-workload-data';
import { makeCourseTeachingComplementaryActivitiesData } from 'test/factories/make-course-teaching-complementary-activities-data';
import { makeStudent } from 'test/factories/make-student';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';
import { makeTeacher } from 'test/factories/make-teacher';
import { makeTeacherCourse } from 'test/factories/make-teacher-course';
import { makeTeacherResearchAndExtensionProjectsData } from 'test/factories/make-teacher-research-and-extension-projects-data';
import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';
import type { ToolRequest } from '../assistant-tool';
import { toConsultedData, toModelJson } from '../tool-result';

const CURRENT_YEAR = 2026;
const ACTION_PLAN = 'Contratar monitores para as turmas noturnas';

const TOOL_NAMES = [
  'get_active_students',
  'get_departures',
  'get_registration_locks',
  'get_admissions',
  'get_completion_work',
  'get_internships',
  'get_student_activities',
  'get_coordination',
  'get_teacher_productions',
  'get_teacher_projects',
  'get_teacher_workload',
  'get_incoming_student_profile',
];

let assistant: ReturnType<typeof makeCourseQuestionAnswerer>;

const run = (tool: string, request: Partial<ToolRequest> = {}) =>
  assistant.catalog.findByName(tool)!.run({
    courseId: assistant.courseId,
    filters: {},
    groupBy: 'year',
    currentYear: CURRENT_YEAR,
    includePeriodTotal: false,
    ...request,
  });

/** O que o modelo lê. */
const read = async (...args: Parameters<typeof run>) =>
  JSON.parse(toModelJson(await run(...args)));

function addTeacher(id: string, { isActive = true, courseId = '' } = {}) {
  assistant.repositories.teacherCourses.teacherCourses.push(
    makeTeacherCourse({
      courseId: courseId || assistant.courseId,
      teacher: makeTeacher(
        { name: `Docente Secreto ${id}`, email: `${id}@ifx.edu.br`, isActive },
        new UniqueEntityId(id),
      ),
    }),
  );
}

function addProductions(teacherId: string, year: number, periodicals: number) {
  assistant.repositories.productions.teacherTechnicalScientificProductionsData.push(
    makeTeacherTechnicalScientificProductionsData({
      teacherId,
      year,
      periodicals,
      congress: 0,
      booksChapter: 0,
      programs: 0,
      abstracts: 0,
    }),
  );
}

function addActiveStudents(
  courseId: string,
  year: number,
  semester: 'first' | 'second',
  byIngress: Record<number, number>,
) {
  assistant.repositories.activeStudents.courseActiveStudentsData.push(
    makeCourseActiveStudentsData({
      courseId,
      year,
      semester,
      activeStudentsByIngress: Object.entries(byIngress).map(
        ([ingressYear, numberOfStudents]) =>
          ActiveStudentsByIngress.create({
            ingressYear: Number(ingressYear),
            numberOfStudents,
          }),
      ),
    }),
  );
}

/** Um registro de cada categoria. */
function fillCourse(courseId: string, amount: number) {
  const { repositories } = assistant;
  const period = { courseId, year: 2025, semester: 'first' as const };
  const teacherId = `teacher-of-${courseId}`;
  const student = makeStudent({
    courseId,
    name: `Discente Secreto ${courseId}`,
    email: `aluno-${courseId}@ifx.edu.br`,
    matriculation: '2025777001',
  });

  addTeacher(teacherId, { courseId });
  addActiveStudents(courseId, 2025, 'first', { 2020: amount });
  addProductions(teacherId, 2025, amount);
  repositories.departures.courseDepartureData.push(
    makeCourseDepartureData({ ...period, completed: amount }),
  );
  repositories.locks.courseRegistrationLockData.push(
    makeCourseRegistrationLockData({ ...period, workload: amount }),
  );
  repositories.admissions.courseStudentsData.push(
    makeCourseStudentsData({ ...period, vacancies: amount }),
  );
  repositories.works.courseCompletionWorkData.push(
    makeCourseCompletionWorkData({ ...period, defenses: amount }),
  );
  repositories.internships.courseInternshipData.push(
    makeCourseInternshipData({
      ...period,
      conclusionTimeInDays: amount,
      studentMatriculation: '2025777002',
    }),
  );
  repositories.teaching.courseTeachingComplementaryActivitiesData.push(
    makeCourseTeachingComplementaryActivitiesData({
      ...period,
      subjectMonitoring: amount,
    }),
  );
  repositories.coordination.courseCoordinationData.push(
    makeCourseCoordinationData({
      ...period,
      meetingsByNde: amount,
      academicActionPlans: ACTION_PLAN,
      administrativeActionPlans: ACTION_PLAN,
    }),
  );
  repositories.projects.teacherResearchAndExtensionProjectsData.push(
    makeTeacherResearchAndExtensionProjectsData({
      year: 2025,
      semester: 'first',
      teacherId,
      researchProjects: amount,
    }),
  );
  repositories.workloads.courseTeacherWorkloadData.push(
    makeCourseTeacherWorkloadData({
      ...period,
      teacherId,
      workloadInHours: amount,
    }),
  );
  repositories.students.items.push(student);
  repositories.incoming.items.push(
    makeStudentIncomingData({ studentId: student.id.toString(), year: 2025 }),
  );
}

describe('Data tools', () => {
  beforeEach(() => {
    assistant = makeCourseQuestionAnswerer();
  });

  it('ATOL-03 offers one tool for each category of data', () => {
    expect(assistant.catalog.tools.map(({ name }) => name)).toEqual([
      ...TOOL_NAMES,
      'get_inep_criterion',
    ]);
  });

  it('ATOL-02 gives the same data whatever the question is', async () => {
    fillCourse(assistant.courseId, 4321);
    const plan = { calls: [{ tool: 'get_registration_locks' }] };
    assistant.languageModel.reply(plan, 'Sim.', plan, 'Não.');

    const first = await assistant.ask('Por que os alunos trancam?');
    const second = await assistant.ask('A carga horária é pesada?');

    expect(first.consultedData).toHaveLength(1);
    expect(second.consultedData).toEqual(first.consultedData);
  });

  it('ATOL-02 gives the latest count of active students of each year, by year of entry', async () => {
    addTeacher('a');
    addTeacher('b');
    addTeacher('retired', { isActive: false });
    addActiveStudents(assistant.courseId, 2024, 'first', { 2020: 90 });
    addActiveStudents(assistant.courseId, 2025, 'first', { 2020: 80 });
    addActiveStudents(assistant.courseId, 2025, 'second', { 2019: 5, 2021: 70 });

    const result = await read('get_active_students');

    expect(result.records).toEqual([
      {
        year: 2025,
        snapshot: 'most recent',
        semestersWithRecords: ['second'],
        totalActiveStudents_alunosAtivos: 75,
        activeStudentsByIngressYear: { 2019: 5, 2021: 70 },
      },
      {
        year: 2024,
        snapshot: 'past, not the current situation',
        semestersWithRecords: ['first'],
        totalActiveStudents_alunosAtivos: 90,
      },
    ]);
    expect(result.periodValues).toEqual([
      expect.objectContaining({
        activeTeachersToday_docentesAtivos: 2,
        activeStudentsPerActiveTeacher: 37.5,
      }),
    ]);
  });

  it('ATOL-02 splits the active students of the years the question names', async () => {
    addActiveStudents(assistant.courseId, 2024, 'first', { 2020: 90 });
    addActiveStudents(assistant.courseId, 2025, 'first', { 2020: 80 });

    const { records } = await read('get_active_students', {
      filters: { yearFrom: 2024 },
    });

    expect(
      records.map(
        (record: Record<string, unknown>) => record.activeStudentsByIngressYear,
      ),
    ).toEqual([{ 2020: 80 }, { 2020: 90 }]);
  });

  it('ATOL-02 does not divide the students of an old count by the teachers of today', async () => {
    addTeacher('a');
    addActiveStudents(assistant.courseId, 2020, 'first', { 2019: 50 });
    addActiveStudents(assistant.courseId, 2025, 'first', { 2020: 80 });

    const result = await read('get_active_students', {
      filters: { yearTo: 2020 },
    });

    expect(result.records).toEqual([
      expect.objectContaining({
        year: 2020,
        snapshot: 'past, not the current situation',
      }),
    ]);
    expect(result).not.toHaveProperty('periodValues');
  });

  describe('departures', () => {
    beforeEach(() => {
      const departures = { transfers: 3, completed: 11, removals: 0 };
      assistant.repositories.departures.courseDepartureData.push(
        ...[
          { year: 2024, semester: 'first' as const, dropouts: 4 },
          { year: 2025, semester: 'first' as const, dropouts: 6 },
          { year: 2025, semester: 'second' as const, dropouts: 5 },
        ].map((data) =>
          makeCourseDepartureData({
            courseId: assistant.courseId,
            withdrawals: 1,
            ...departures,
            ...data,
          }),
        ),
      );
      addActiveStudents(assistant.courseId, 2025, 'first', { 2020: 999 });
      addActiveStudents(assistant.courseId, 2025, 'second', { 2020: 100 });
    });

    it('ATOL-02 sums the year and recomputes the dropout rate', async () => {
      const { records } = await read('get_departures');

      expect(records[0]).toMatchObject({
        year: 2025,
        graduates_formados: 22,
        totalDropouts_evasao: 13,
        transfers_transferencias: 6,
        dropoutRatePercent_taxaDeEvasao: 13,
      });
    });

    it('ATOL-02 says the rate is missing in a year without active students', async () => {
      const { records } = await read('get_departures');

      expect(records[1]).toMatchObject({
        year: 2024,
        missingData: [expect.stringContaining('dropout rate')],
      });
      expect(records[1]).not.toHaveProperty('dropoutRatePercent_taxaDeEvasao');
    });

    it('ATOL-02 has no dropout rate by semester', async () => {
      const { records } = await read('get_departures', { groupBy: 'semester' });

      expect(records[0]).toMatchObject({ year: 2025, semester: 'second' });
      expect(records[0]).not.toHaveProperty('dropoutRatePercent_taxaDeEvasao');
    });
  });

  it('ATOL-02 gives the total of locks and each reason', async () => {
    assistant.repositories.locks.courseRegistrationLockData.push(
      makeCourseRegistrationLockData({
        courseId: assistant.courseId,
        year: 2025,
        difficultyInDiscipline: 1,
        workload: 2,
        teacherMethodology: 3,
        incompatibilityWithWork: 4,
        lossOfInterest: 5,
        other: 6,
      }),
    );

    const { records } = await read('get_registration_locks');

    expect(records[0]).toMatchObject({
      totalLocks_trancamentos: 21,
      locksByReason: {
        difficultyInDiscipline: 1,
        excessiveWorkload: 2,
        teacherMethodology: 3,
        incompatibilityWithWork: 4,
        lossOfInterest: 5,
        otherReasons: 6,
      },
    });
  });

  it('ATOL-02 recomputes the candidates per vacancy from the sums', async () => {
    assistant.repositories.admissions.courseStudentsData.push(
      ...(
        [
          ['first', 10, 100],
          ['second', 30, 60],
        ] as const
      ).map(([semester, vacancies, subscribers]) =>
        makeCourseStudentsData({
          courseId: assistant.courseId,
          year: 2025,
          semester,
          vacancies,
          subscribers,
          entrants: 9,
        }),
      ),
    );

    const { records } = await read('get_admissions');

    expect(records[0]).toMatchObject({
      vacancies_vagas: 40,
      entranceExamSubscribers_inscritos: 160,
      entrants_ingressantes: 18,
      candidatesPerVacancy_inscritosPorVaga: 4,
    });
  });

  it('ATOL-02 counts the internships, the advisors and the average duration', async () => {
    assistant.repositories.internships.courseInternshipData.push(
      ...(
        [
          ['a', 100, 'internship'],
          ['a', 200, 'employmentContract'],
          ['b', 180, 'internship'],
        ] as const
      ).map(([advisorId, conclusionTimeInDays, employmentType]) =>
        makeCourseInternshipData({
          courseId: assistant.courseId,
          year: 2025,
          advisorId,
          conclusionTimeInDays,
          employmentType,
        }),
      ),
    );

    const { records } = await read('get_internships');

    expect(records[0]).toMatchObject({
      internships_estagios: 3,
      distinctAdvisors_orientadores: 2,
      internshipsPerAdvisor: 1.5,
      averageDurationInDays_duracaoMedia: 160,
      byEmploymentType: {
        internshipContract: 2,
        employmentContract_CLT: 1,
        independentContractor_PJ: 0,
      },
    });
  });

  it('ATOL-02 recomputes all years together from the source, not from yearly averages', async () => {
    assistant.repositories.internships.courseInternshipData.push(
      ...(
        [
          [2024, 'a', 100],
          [2025, 'a', 200],
          [2025, 'b', 300],
          [2025, 'b', 400],
        ] as const
      ).map(([year, advisorId, conclusionTimeInDays]) =>
        makeCourseInternshipData({
          courseId: assistant.courseId,
          year,
          advisorId,
          conclusionTimeInDays,
        }),
      ),
    );

    const { periodValues } = await read('get_internships', {
      includePeriodTotal: true,
    });

    expect(periodValues).toEqual([
      expect.objectContaining({
        period: '2024 to 2025, all years together',
        internships_estagios: 4,
        distinctAdvisors_orientadores: 2,
        averageDurationInDays_duracaoMedia: 250,
      }),
    ]);
    expect(
      await read('get_internships', {
        filters: { yearFrom: 2025 },
        includePeriodTotal: true,
      }),
    ).not.toHaveProperty('periodValues');
    expect(await read('get_internships')).not.toHaveProperty('periodValues');
  });

  it('ATOL-02 leaves out the activities without a record instead of giving zero', async () => {
    const { teaching, research } = assistant.repositories;
    const { courseId } = assistant;
    teaching.courseTeachingComplementaryActivitiesData.push(
      makeCourseTeachingComplementaryActivitiesData({
        courseId,
        year: 2025,
        subjectMonitoring: 12,
      }),
    );
    research.courseSearchComplementaryActivitiesData.push(
      makeCourseSearchComplementaryActivitiesData({
        courseId,
        year: 2024,
        participationInEvents: 0,
      }),
    );

    const { records } = await read('get_student_activities');

    expect(records[0]).toMatchObject({
      year: 2025,
      teaching_ensino: { tutoring_monitoria: 12 },
      missingData: ['research', 'extensionComplementary', 'extension'],
    });
    expect(records[0]).not.toHaveProperty('research_pesquisa');
    expect(records[1]).toMatchObject({
      year: 2024,
      research_pesquisa: { participationsInScientificEvents_eventos: 0 },
    });
  });

  it('ATOL-02 gives the meetings and only the existence of the action plans', async () => {
    assistant.repositories.coordination.courseCoordinationData.push(
      ...(
        [
          [2024, 'first', 0, undefined],
          [2025, 'first', 2, ACTION_PLAN],
          [2025, 'second', 3, ' '],
        ] as const
      ).map(([year, semester, meetingsByNde, academicActionPlans]) =>
        makeCourseCoordinationData({
          courseId: assistant.courseId,
          year,
          semester,
          meetingsByNde,
          academicActionPlans,
          administrativeActionPlans: undefined,
        }),
      ),
    );

    const { records, periodValues } = await read('get_coordination');

    expect(records).toEqual([
      expect.objectContaining({
        year: 2025,
        ndeMeetings: 5,
        hasActionPlan_planoDeAcao: true,
        semestersWithActionPlan: 1,
      }),
      expect.objectContaining({
        year: 2024,
        ndeMeetings: 0,
        hasActionPlan_planoDeAcao: false,
      }),
    ]);
    expect(periodValues).toEqual([
      {
        period: '2024 to 2025',
        semestersWithNdeMeetings: 2,
        semestersWithRecords: 3,
      },
    ]);

    const total = await read('get_coordination', { includePeriodTotal: true });
    expect(total.periodValues).toEqual([
      expect.objectContaining({
        period: '2024 to 2025, all years together',
        ndeMeetings: 5,
        semestersWithNdeMeetings: 2,
        semestersWithRecords: 3,
      }),
    ]);
  });

  describe('teacher productions', () => {
    it.each([
      [[9, 9, 0, 0], 5, 2],
      [[9, 7, 0, 0], 4, 2],
      [[4, 5, 0, 0], 3, 2],
      [[1, 9, 0, 0], 2, 2],
      [[9, 0, 0, 0], 1, 0],
    ])(
      'ATOL-02 calculates the grade of 2.16 for %j productions as %i',
      async (productions, grade, teachersAtTheCut) => {
        productions.forEach((total, index) => {
          addTeacher(`t${index}`);
          [2024, 2025, 2026].forEach((year) =>
            addProductions(`t${index}`, year, year === 2025 ? total : 0),
          );
        });

        const result = await run('get_teacher_productions');

        expect(result.concept).toEqual({ value: grade, isMinimum: false });
        expect(JSON.parse(toModelJson(result)).periodValues[0]).toMatchObject({
          calculatedGrade_conceito: grade,
          activeTeachers_docentesAtivos: 4,
          teachersAtTheGradeCut: teachersAtTheCut,
        });
      },
    );

    it('ATOL-02 calls the grade a minimum when a year of the window is missing', async () => {
      addTeacher('a');
      addTeacher('b');
      addProductions('a', 2025, 9);
      addProductions('a', 2023, 50);

      const result = await run('get_teacher_productions', {
        filters: { yearFrom: 2023, yearTo: 2023 },
      });

      expect(result.concept).toEqual({ value: 5, isMinimum: true });
      const [window] = JSON.parse(toModelJson(result)).periodValues;
      expect(window.calculatedGradeAtLeast_conceitoPeloMenos).toBe(5);
      expect(window.notes).toEqual([
        'No records in 2024, 2026: the calculated grade is a minimum, it can be higher.',
        '1 active teachers have no records in the window and count in the total.',
      ]);
      expect(result.limitations).toEqual([
        'Faltam registros de produção em 2024 e 2026: o conceito pode ser maior.',
        '1 docentes ativos não têm registro de 2024 a 2026 e contam no total.',
      ]);
      expect(toConsultedData(result).at(-1)).toMatchObject({
        period: '2024 a 2026',
        values: expect.arrayContaining([
          {
            id: 'get_teacher_productions:concept',
            label: 'Conceito calculado no 2.16 (pelo menos)',
            value: '5',
          },
        ]),
      });
    });

    it('ATOL-02 has no grade without productions in the window', async () => {
      addTeacher('a');
      addProductions('a', 2020, 9);

      const result = await run('get_teacher_productions');

      expect(result.concept).toBeUndefined();
      expect(result.periodValues).toEqual([]);
    });
  });

  it('ATOL-02 counts productions and projects of active teachers only', async () => {
    addTeacher('a');
    addTeacher('retired', { isActive: false });
    addProductions('a', 2025, 3);
    addProductions('retired', 2025, 40);
    assistant.repositories.projects.teacherResearchAndExtensionProjectsData.push(
      ...['a', 'retired'].map((teacherId) =>
        makeTeacherResearchAndExtensionProjectsData({
          teacherId,
          year: 2025,
          researchProjects: 2,
          extensionProjects: 1,
        }),
      ),
    );

    const productions = await read('get_teacher_productions');
    const projects = await read('get_teacher_projects');

    expect(productions.records[0].totalProductions_producoes).toBe(3);
    expect(projects.records[0]).toMatchObject({
      researchProjects_pesquisa: 2,
      extensionProjects_extensao: 1,
    });
  });

  it('ATOL-02 gives the workload of all teachers together', async () => {
    assistant.repositories.workloads.courseTeacherWorkloadData.push(
      ...(
        [
          ['a', 100],
          ['a', 60],
          ['b', 90],
        ] as const
      ).map(([teacherId, workloadInHours]) =>
        makeCourseTeacherWorkloadData({
          courseId: assistant.courseId,
          year: 2025,
          teacherId,
          workloadInHours,
        }),
      ),
    );

    const { records } = await read('get_teacher_workload');

    expect(records[0]).toMatchObject({
      totalHours_cargaHoraria: 250,
      teachers_docentes: 2,
      averageHoursPerTeacher: 125,
    });
  });

  it('ATOL-02 counts the answers of the incoming students', async () => {
    const student = makeStudent({ courseId: assistant.courseId });
    const studentId = student.id.toString();
    const studentIncomingDataId = 'incoming-1';
    assistant.repositories.students.items.push(student);
    assistant.repositories.incoming.items.push(
      makeStudentIncomingData({
        studentId,
        englishProficiencyLevel: 'low',
        studentHobbyOrHabitData: [
          StudentHobbyOrHabitData.create({
            studentIncomingDataId,
            hobbyOrHabit: 'reading',
          }),
        ],
        studentCourseChoiceReasonData: [
          StudentCourseChoiceReasonData.create({
            studentIncomingDataId,
            choiceReason: 'courseQuality',
            description: '',
          }),
        ],
      }),
      makeStudentIncomingData({ studentId, englishProficiencyLevel: 'fluent' }),
    );

    const { records } = await read('get_incoming_student_profile');

    expect(records[0]).toMatchObject({
      surveyAnswers_questionarios: 2,
      englishLevel: {
        low_baixo: 1,
        intermediate_intermediario: 0,
        fluent_fluente: 1,
      },
      hobbies: { reading: 1, videoGames: 0 },
      courseChoiceReasons: { courseQuality: 1 },
      preferNightClasses_noturno: 0,
    });
  });

  it.each(TOOL_NAMES)(
    'ATOL-07 %s reads only the course of the request',
    async (tool) => {
      fillCourse(assistant.courseId, 4321);
      const alone = await read(tool);

      fillCourse('course-2', 9876);

      expect(alone.records).toHaveLength(1);
      expect(await read(tool)).toEqual(alone);
    },
  );

  it('ATOL-07 does not let the model choose a course', async () => {
    assistant.languageModel.reply({ calls: [] }, 'Não sei.');

    await assistant.ask('Quantos alunos há?').catch(() => {});

    const [{ schema }] = assistant.languageModel.requests;
    expect(JSON.stringify(schema)).toContain('get_active_students');
    expect(JSON.stringify(schema)).not.toMatch(/course_?id/i);
  });

  it.each(TOOL_NAMES)(
    'ATOL-08 %s sends no person and no action plan',
    async (tool) => {
      fillCourse(assistant.courseId, 4321);

      const result = await run(tool);
      const sent = toModelJson(result) + JSON.stringify(toConsultedData(result));

      expect(result.records).toHaveLength(1);
      expect(sent).not.toMatch(/Secreto|@|2025777|teacher-of|Contratar/);
    },
  );

  it('ATOL-08 masks the personal data of the question in both calls', async () => {
    fillCourse(assistant.courseId, 4321);
    assistant.languageModel.reply(
      { calls: [{ tool: 'get_admissions' }] },
      'Sim.',
    );

    await assistant.ask('O aluno 2025777001, ana@ifx.edu.br, entrou?');

    const { requests, writings } = assistant.languageModel;
    expect(writings).toHaveLength(1);
    expect(requests[0].user + writings[0].user).not.toMatch(
      /2025777001|ana@ifx/,
    );
  });

  it.each(TOOL_NAMES)(
    'ATOL-09 %s speaks English, with the official Portuguese term beside it',
    async (tool) => {
      fillCourse(assistant.courseId, 4321);

      const result = await run(tool);
      const { description } = assistant.catalog.findByName(tool)!;
      const json = toModelJson(result);
      const withoutTerms = (description + json).replace(/\([^)]*\)/g, '');

      expect(result.category).toMatch(/^[a-z_]+ \(.+\)/);
      // Sem acento nem rótulo da tela fora dos parênteses: não há português.
      expect(withoutTerms).not.toMatch(/[à-ü]/i);
      toConsultedData(result)
        .flatMap(({ label, values }) => [
          label,
          ...values.map((value) => value.label),
        ])
        .filter((label) => label.includes(' '))
        .forEach((label) => expect(withoutTerms).not.toContain(label));
    },
  );
});
