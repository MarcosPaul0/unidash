import { ActiveStudentsByIngress } from '@/domain/entities/active-students-by-ingress';
import { StudentCourseChoiceReasonData } from '@/domain/entities/student-course-choice-reason-data';
import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { makeCourseAssistant } from 'test/course-assistant/make-course-assistant';
import { makeCourseActiveStudentsData } from 'test/factories/make-course-active-students-data';
import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { makeCourseCoordinationData } from 'test/factories/make-course-coordination-data';
import { makeCourseDepartureData } from 'test/factories/make-course-departure-data';
import { makeCourseExtensionComplementaryActivitiesData } from 'test/factories/make-course-extension-complementary-activities-data';
import { makeCourseInternshipData } from 'test/factories/make-course-internship-data';
import { makeCourseRegistrationLockData } from 'test/factories/make-course-registration-lock-data';
import { makeCourseStudentsData } from 'test/factories/make-course-students-data';
import { makeCourseTeachingComplementaryActivitiesData } from 'test/factories/make-course-teaching-complementary-activities-data';
import { makeStudent } from 'test/factories/make-student';
import { makeStudentIncomingData } from 'test/factories/make-student-incoming-data';

const NO_TEACHING = {
  subjectMonitoring: 0,
  sponsorshipOfNewStudents: 0,
  providingTraining: 0,
  coursesInTheArea: 0,
  coursesOutsideTheArea: 0,
  electivesDisciplines: 0,
  complementaryCoursesInTheArea: 0,
  preparationForTest: 0,
};
const NO_COORDINATION = {
  servicesRequestsBySystem: 0,
  servicesRequestsByEmail: 0,
  resolutionActions: 0,
  administrativeDecisionActions: 0,
  meetingsByNde: 0,
  meetingsByBoardOfDirectors: 0,
  meetingsByUndergraduateChamber: 0,
  meetingsByCourseCouncil: 0,
  academicActionPlans: null,
  administrativeActionPlans: null,
};

describe('Assistant topics', () => {
  let assistant: ReturnType<typeof makeCourseAssistant>;
  let courseId: string;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
    assistant = makeCourseAssistant();
    courseId = assistant.courseId;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function collect(topicId: string, askedYears: number[] = []) {
    const evidence = await assistant.catalog
      .findById(topicId)!
      .collect({ courseId, askedYears, currentYear: 2026 });

    return {
      ...evidence,
      texts: evidence.facts.map((fact) => fact.text),
      statusOf: (text: string) =>
        evidence.requirements.find((item) => item.text === text)?.status,
    };
  }

  const activeStudents = (
    year: number,
    semester: 'first' | 'second',
    total: number,
  ) =>
    makeCourseActiveStudentsData({
      courseId,
      year,
      semester,
      activeStudentsByIngress: [
        ActiveStudentsByIngress.create({
          ingressYear: year,
          numberOfStudents: total - 10,
        }),
        ActiveStudentsByIngress.create({
          ingressYear: year - 1,
          numberOfStudents: 10,
        }),
      ],
    });

  it('ASST-20 covers the ten topics with their indicators', () => {
    expect(
      assistant.catalog.topics.map(({ label, indicator }) => [
        label,
        indicator,
      ]),
    ).toEqual([
      ['Estágio', '1.7'],
      ['Atividades complementares', '1.10'],
      ['Trabalho de conclusão de curso', '1.11'],
      ['Apoio ao discente', '1.12'],
      ['Vagas', '1.20'],
      ['NDE e colegiado', '2.1 e 2.12'],
      ['Coordenação do curso', '2.3'],
      ['Evasão e formados', null],
      ['Perfil do ingressante', null],
      ['Produção docente', '2.16'],
    ]);
  });

  it('ASST-20 describes internships', async () => {
    assistant.repositories.internships.courseInternshipData.push(
      ...[
        { advisorId: 'a', conclusionTimeInDays: 100 },
        { advisorId: 'a', conclusionTimeInDays: 101 },
        { advisorId: 'a', conclusionTimeInDays: 90 },
        { advisorId: 'b', conclusionTimeInDays: 90 },
        { advisorId: 'c', conclusionTimeInDays: 0, courseId: 'outro' },
      ].map((data) =>
        makeCourseInternshipData({ courseId, year: 2024, ...data }),
      ),
    );

    const { texts, facts } = await collect('estagio');

    expect(texts).toEqual([
      'Em 2024 foram registrados 4 estágios',
      'Em 2024 houve 2 orientadores de estágio distintos, com média de 2 estágios por orientador',
      'Em 2024 os estágios duraram em média 95 dias',
    ]);
    expect(facts.every((fact) => fact.period === '2024')).toBe(true);
  });

  it('ASST-20 describes complementary activities by group, largest types first', async () => {
    assistant.repositories.teaching.courseTeachingComplementaryActivitiesData.push(
      makeCourseTeachingComplementaryActivitiesData({
        ...NO_TEACHING,
        courseId,
        year: 2024,
        subjectMonitoring: 5,
        providingTraining: 1,
      }),
      makeCourseTeachingComplementaryActivitiesData({
        ...NO_TEACHING,
        courseId,
        year: 2024,
        semester: 'second',
        subjectMonitoring: 3,
        coursesInTheArea: 4,
        electivesDisciplines: 4,
      }),
    );

    expect((await collect('atividades_complementares')).texts).toEqual([
      'Em 2024 houve 17 registros de atividades de ensino em 4 tipos, sendo os maiores: monitoria de disciplinas (8), cursos relacionados à área do curso (4) e disciplinas eletivas (4)',
    ]);
  });

  it('ASST-20 describes completion works, summing the semesters', async () => {
    assistant.repositories.works.courseCompletionWorkData.push(
      makeCourseCompletionWorkData({
        courseId,
        year: 2023,
        enrollments: 19,
        defenses: 6,
        abandonments: 13,
      }),
      makeCourseCompletionWorkData({
        courseId,
        year: 2023,
        semester: 'second',
        enrollments: 16,
        defenses: 8,
        abandonments: 8,
      }),
    );

    expect((await collect('tcc')).texts).toEqual([
      'Em 2023 houve 35 matrículas em TCC',
      'Em 2023 houve 14 defesas de TCC',
      'Em 2023 houve 21 abandonos de TCC',
    ]);
  });

  it('ASST-20 describes student support', async () => {
    assistant.repositories.teaching.courseTeachingComplementaryActivitiesData.push(
      makeCourseTeachingComplementaryActivitiesData({
        ...NO_TEACHING,
        courseId,
        year: 2024,
        subjectMonitoring: 8,
        sponsorshipOfNewStudents: 3,
      }),
    );
    assistant.repositories.extensionComplementary.courseExtensionComplementaryActivitiesData.push(
      makeCourseExtensionComplementaryActivitiesData({
        courseId,
        year: 2024,
        studentRepresentation: 6,
      }),
    );

    expect((await collect('apoio_discente')).texts).toEqual([
      'Em 2024 houve 8 registros de monitoria',
      'Em 2024 houve 3 registros de apadrinhamento de ingressantes',
      'Em 2024 houve 6 registros de representação estudantil',
    ]);
  });

  it('ASST-20 describes vacancies and the latest students per active teacher', async () => {
    assistant.repositories.students.courseStudentsData.push(
      makeCourseStudentsData({
        courseId,
        year: 2025,
        vacancies: 35,
        subscribers: 336,
        entrants: 36,
      }),
      makeCourseStudentsData({
        courseId,
        year: 2024,
        vacancies: 0,
        subscribers: 10,
        entrants: 2,
      }),
    );
    assistant.repositories.activeStudents.courseActiveStudentsData.push(
      activeStudents(2025, 'second', 105),
      activeStudents(2025, 'first', 210),
      activeStudents(2024, 'second', 300),
    );
    [true, true, true, true, false].forEach((isActive) =>
      assistant.addTeacher({}, { isActive }),
    );

    expect((await collect('vagas')).texts).toEqual([
      'Em 2025 houve 35 vagas, 336 inscritos e 36 ingressantes',
      'Em 2025 houve 9,6 inscritos por vaga',
      'Em 2024 houve 0 vagas, 10 inscritos e 2 ingressantes',
      'Em 2025 havia 105 alunos ativos, 26,3 para cada um dos 4 docentes ativos hoje',
    ]);
  });

  it('ASST-20 describes the meetings of NDE and course council', async () => {
    assistant.repositories.coordination.courseCoordinationData.push(
      ...[
        { year: 2023, meetingsByNde: 0, meetingsByCourseCouncil: 1 },
        {
          year: 2023,
          semester: 'second' as const,
          meetingsByNde: 5,
          meetingsByCourseCouncil: 3,
        },
        { year: 2024, meetingsByNde: 3, meetingsByCourseCouncil: 3 },
      ].map((data) =>
        makeCourseCoordinationData({ ...NO_COORDINATION, courseId, ...data }),
      ),
    );

    expect((await collect('nde_colegiado')).texts).toEqual([
      'Em 2024 houve 3 reuniões do NDE',
      'Em 2024 houve 3 reuniões do conselho de curso',
      'Em 2023 houve 5 reuniões do NDE',
      'Em 2023 houve 4 reuniões do conselho de curso',
      'O NDE se reuniu em 2 dos 3 semestres registrados em 2023 e 2024',
    ]);
  });

  it('ASST-20 describes the coordination', async () => {
    assistant.repositories.coordination.courseCoordinationData.push(
      makeCourseCoordinationData({
        ...NO_COORDINATION,
        courseId,
        year: 2024,
        servicesRequestsBySystem: 60,
        servicesRequestsByEmail: 40,
        resolutionActions: 2,
        administrativeDecisionActions: 3,
        meetingsByBoardOfDirectors: 4,
        meetingsByUndergraduateChamber: 5,
        academicActionPlans: 'Reunir a professora Ana Prado',
      }),
      makeCourseCoordinationData({
        ...NO_COORDINATION,
        courseId,
        year: 2024,
        semester: 'second',
        academicActionPlans: '  ',
        administrativeActionPlans: '',
      }),
    );

    expect((await collect('coordenacao')).texts).toEqual([
      'Em 2024 a coordenação registrou 100 atendimentos',
      'Em 2024 a coordenação registrou 5 resoluções e decisões administrativas',
      'Em 2024 houve 9 reuniões da diretoria e da câmara de graduação',
      'Em 2024 há plano de ação em 1 dos 2 semestres registrados',
    ]);
  });

  it('ASST-20 describes dropout with the formula of the dashboard', async () => {
    const departure = {
      courseId,
      completed: 7,
      dropouts: 26,
      withdrawals: 3,
      removals: 2,
      transfers: 50,
      deaths: 50,
      newExams: 50,
      maximumDuration: 50,
    };
    assistant.repositories.departures.courseDepartureData.push(
      makeCourseDepartureData({ ...departure, year: 2024 }),
      makeCourseDepartureData({ ...departure, year: 2023 }),
    );
    assistant.repositories.activeStudents.courseActiveStudentsData.push(
      activeStudents(2024, 'first', 217),
    );
    assistant.repositories.locks.courseRegistrationLockData.push(
      makeCourseRegistrationLockData({
        courseId,
        year: 2024,
        difficultyInDiscipline: 1,
        workload: 2,
        teacherMethodology: 3,
        incompatibilityWithWork: 4,
        lossOfInterest: 5,
        other: 6,
      }),
    );

    expect((await collect('evasao_formados')).texts).toEqual([
      'Em 2024 houve 7 formados',
      'Em 2024 houve 31 saídas sem conclusão, somando abandonos, desistências e remoções',
      'Em 2024 a taxa de evasão foi de 14%',
      'Em 2024 havia 217 alunos ativos',
      'Os alunos ativos mais antigos em 2024 ingressaram em 2023, 1 ano antes de 2024 (10 alunos)',
      'Dos alunos ativos em 2024, 207 ingressaram em 2024 e 10 ingressaram em 2023',
      'Em 2024 houve 21 trancamentos de matrícula',
      'Em 2023 houve 7 formados',
      'Em 2023 houve 31 saídas sem conclusão, somando abandonos, desistências e remoções',
    ]);
  });

  it('ASST-28 tells the oldest entry year among the active students and how long ago it was', async () => {
    const byIngress = (students: Record<number, number>) =>
      Object.entries(students).map(([ingressYear, numberOfStudents]) =>
        ActiveStudentsByIngress.create({
          ingressYear: Number(ingressYear),
          numberOfStudents,
        }),
      );
    assistant.repositories.activeStudents.courseActiveStudentsData.push(
      makeCourseActiveStudentsData({
        courseId,
        year: 2025,
        semester: 'first',
        activeStudentsByIngress: byIngress({ 2015: 0, 2016: 1, 2024: 42, 2025: 35 }),
      }),
      makeCourseActiveStudentsData({
        courseId,
        year: 2024,
        semester: 'first',
        activeStudentsByIngress: byIngress({ 2024: 38 }),
      }),
      makeCourseActiveStudentsData({
        courseId,
        year: 2023,
        semester: 'first',
        activeStudentsByIngress: byIngress({ 2023: 0 }),
      }),
    );

    expect((await collect('evasao_formados')).texts).toEqual([
      'Em 2025 havia 78 alunos ativos',
      'Os alunos ativos mais antigos em 2025 ingressaram em 2016, 9 anos antes de 2025 (1 aluno)',
      'Dos alunos ativos em 2025, 35 ingressaram em 2025, 42 ingressaram em 2024 e 1 ingressou em 2016',
      'Em 2024 havia 38 alunos ativos',
      'Os alunos ativos mais antigos em 2024 ingressaram em 2024, no mesmo ano (38 alunos)',
      'Dos alunos ativos em 2024, 38 ingressaram em 2024',
      'Em 2023 havia 0 alunos ativos',
    ]);
  });

  it.each([
    ['with the year of the count', [2022, 2025], 2025, 7],
    ['with an older count', [2022, 2024], 2024, 9],
    ['alone, counting in the latest record', [2022], 2025, 7],
  ])('ASST-28 answers about an entry year asked %s', async (_, askedYears, year, total) => {
    assistant.repositories.activeStudents.courseActiveStudentsData.push(
      ...[
        { year: 2025, numberOfStudents: 7 },
        { year: 2024, numberOfStudents: 9 },
      ].map((data) =>
        makeCourseActiveStudentsData({
          courseId,
          year: data.year,
          semester: 'first',
          activeStudentsByIngress: [
            ActiveStudentsByIngress.create({ ingressYear: 2021, numberOfStudents: 1 }),
            ActiveStudentsByIngress.create({
              ingressYear: 2022,
              numberOfStudents: data.numberOfStudents,
            }),
          ],
        }),
      ),
    );

    const { facts } = await collect('evasao_formados', askedYears);

    expect(facts.filter(({ kind }) => kind === 'askedIngress')).toEqual([
      expect.objectContaining({
        id: 'askedIngress_2022',
        period: String(year),
        text: `${total} alunos que ingressaram em 2022 estavam ativos em ${year}`,
      }),
    ]);
  });

  it('ASST-28 does not take the year of the count for an entry year', async () => {
    assistant.repositories.activeStudents.courseActiveStudentsData.push(
      activeStudents(2024, 'first', 217),
    );

    const { facts } = await collect('evasao_formados', [2024]);

    expect(facts.map(({ kind }) => kind)).not.toContain('askedIngress');
  });

  it('ASST-20 describes the incoming students', async () => {
    ['low', 'low', 'fluent'].forEach((level, index) => {
      const studentId = `student-${index}`;
      assistant.studentsRepository.items.push(
        makeStudent({ courseId }, new UniqueEntityId(studentId)),
      );
      assistant.repositories.incoming.items.push(
        makeStudentIncomingData({
          studentId,
          year: 2025,
          englishProficiencyLevel: level as 'low' | 'fluent',
          currentEducation: 'none',
          workExpectation: 'undecided',
          studentCourseChoiceReasonData: [
            StudentCourseChoiceReasonData.create({
              studentIncomingDataId: studentId,
              choiceReason: 'courseQuality',
              description: 'texto livre',
            }),
          ],
        }),
      );
    });

    expect((await collect('perfil_ingressante')).texts).toEqual([
      'Em 2025 houve 3 questionários de ingressantes respondidos',
      'Em 2025, nível de inglês dos ingressantes: baixo (2) e fluente (1)',
      'Em 2025, formação anterior mais comum: nenhuma formação anterior (3)',
      'Em 2025, expectativa de trabalho mais comum: não sabe (3)',
      'Em 2025, motivos mais citados para escolher o curso: qualidade do curso (3)',
    ]);
  });

  const work = (year: number, defenses = 1) =>
    makeCourseCompletionWorkData({
      courseId,
      year,
      enrollments: 1,
      defenses,
      abandonments: 0,
    });

  it('ASST-20 uses the three latest years with records when no year is asked', async () => {
    assistant.repositories.works.courseCompletionWorkData.push(
      ...[2018, 2020, 2022, 2025].map((year) => work(year)),
    );

    const { facts } = await collect('tcc');

    expect([...new Set(facts.map((fact) => fact.period))]).toEqual([
      '2025',
      '2022',
      '2020',
    ]);
  });

  it('ASST-05 uses only the asked years and reports the ones without records', async () => {
    assistant.repositories.works.courseCompletionWorkData.push(
      work(2018),
      work(2025),
    );

    const { facts, limitations } = await collect('tcc', [2018, 2019]);

    expect(new Set(facts.map((fact) => fact.period))).toEqual(
      new Set(['2018']),
    );
    expect(limitations).toContain('Não há registros de 2019.');
  });

  it('ASST-18 separates evidence, records worth zero and missing data', async () => {
    assistant.repositories.coordination.courseCoordinationData.push(
      makeCourseCoordinationData({
        ...NO_COORDINATION,
        courseId,
        year: 2024,
        meetingsByNde: 3,
      }),
    );

    const { requirements, statusOf, limitations } =
      await collect('nde_colegiado');

    expect(requirements[0]).toEqual({
      text: 'atuação do NDE no acompanhamento do PPC',
      status: 'evidence',
      factIds: ['nde_2024', 'ndeSemesters'],
    });
    expect(
      requirements.find((item) => item.text === 'colegiado institucionalizado'),
    ).toEqual({
      text: 'colegiado institucionalizado',
      status: 'noEvidence',
      factIds: ['council_2024'],
    });
    expect(statusOf('titulação do NDE')).toBe('noData');
    expect(limitations.join(' ')).toContain('titulação do NDE');
    expect(limitations.join(' ')).not.toContain('colegiado institucionalizado');
  });

  it('ASST-18 lists every requirement of each INEP topic as missing without records', async () => {
    const expected: Record<string, number> = {
      estagio: 7,
      atividades_complementares: 6,
      tcc: 6,
      apoio_discente: 8,
      vagas: 5,
      nde_colegiado: 12,
      coordenacao: 6,
      producao_docente: 1,
      evasao_formados: 0,
      perfil_ingressante: 0,
    };

    for (const [topicId, total] of Object.entries(expected)) {
      const { requirements, facts } = await collect(topicId);

      expect(facts).toEqual([]);
      expect(requirements).toHaveLength(total);
      expect(requirements.every((item) => item.status === 'noData')).toBe(true);
    }
  });

  it('ASST-18 finds no evidence when less than half of the teachers have productions', async () => {
    assistant.addTeacher({ 2024: 9, 2025: 0, 2026: 0 });
    assistant.addTeacher({});
    assistant.addTeacher({});
    assistant.addTeacher({});

    const { requirements, texts } = await collect('producao_docente');

    expect(texts).toContain(
      'A produção registrada alcança o conceito 1 no indicador 2.16',
    );
    expect(requirements).toEqual([
      expect.objectContaining({ status: 'noEvidence', factIds: ['corte'] }),
    ]);
  });

  it.each([
    ['evasao_formados', 'Evasão e formados'],
    ['perfil_ingressante', 'Perfil do ingressante'],
    ['tcc', 'Trabalho de conclusão de curso'],
  ])('ASST-05 says that %s has no records at all', async (topicId, label) => {
    const { limitations } = await collect(topicId);

    expect(limitations).toContain(`Não há registros do tema "${label}".`);
  });

  it('ASST-19 names the missing years and gives the concept as a minimum', async () => {
    assistant.addTeacher({ 2024: 7 });
    const partial = await collect('producao_docente');

    expect(partial.texts).toContain(
      'A produção registrada alcança pelo menos o conceito 4 no indicador 2.16',
    );
    expect(partial.texts).toContain(
      'Não há registros de produção em 2025 e 2026',
    );
    expect(partial.limitations).toContain(
      'Faltam registros de produção em 2025 e 2026: o conceito pode ser maior.',
    );

    assistant.addTeacher({ 2025: 0, 2026: 0 });
    const complete = await collect('producao_docente');

    expect(complete.texts).toContain(
      'A produção registrada alcança o conceito 4 no indicador 2.16',
    );
    expect(complete.limitations.join(' ')).not.toContain('Faltam registros');
  });

  const INCONCLUSIVE =
    'Não é possível chegar a uma conclusão com os dados do sistema.';

  it('ASST-05 is inconclusive without records and does not ask for a text', async () => {
    assistant.languageModel.reply({ tema: 'tcc' });

    const answer = await assistant.ask('Quantos TCCs foram defendidos?');

    expect(answer).toMatchObject({
      status: 'inconclusive',
      text: INCONCLUSIVE,
      topic: { id: 'tcc' },
      facts: [],
    });
    expect(answer.limitations.join(' ')).toContain('repositório institucional');
    expect(assistant.languageModel.requests).toHaveLength(1);
  });

  it('ASST-05 is inconclusive when only the asked year has no records', async () => {
    assistant.repositories.works.courseCompletionWorkData.push(work(2025));
    assistant.languageModel.reply({ tema: 'tcc' });

    const answer = await assistant.ask('Quantas defesas em 2019?');

    expect(answer).toMatchObject({
      status: 'inconclusive',
      text: INCONCLUSIVE,
    });
    expect(answer.limitations).toContain('Não há registros de 2019.');
  });

  it('ASST-05 is inconclusive for productions older than the window', async () => {
    assistant.addTeacher({ 2023: 40 });
    assistant.languageModel.reply({ tema: 'producao_docente' });

    const answer = await assistant.ask('Os professores publicam?');

    expect(answer).toMatchObject({
      status: 'inconclusive',
      text: INCONCLUSIVE,
    });
    expect(answer.limitations).toContain(
      'Não há registros de produção de 2024 a 2026.',
    );
  });

  it.each([
    ['a média foi de 1.7 estágios por orientador.', false],
    ['pelo indicador 1.7, houve 1 estágio em 2024.', true],
  ])('ASST-09 tells the indicator code from a quantity in "%s"', async (texto, isKept) => {
    assistant.repositories.internships.courseInternshipData.push(
      makeCourseInternshipData({ courseId, year: 2024 }),
    );
    assistant.languageModel.reply(
      { tema: 'estagio' },
      { texto, fatos: ['internships_2024'] },
    );

    const { text } = await assistant.ask('Quantos estágios?');

    expect(text !== null).toBe(isKept);
  });

  it('ASST-05 does not take a registered zero for missing data', async () => {
    assistant.repositories.works.courseCompletionWorkData.push(work(2025, 0));
    assistant.languageModel.reply(
      { tema: 'tcc' },
      { texto: 'em 2025 houve 0 defesas.', fatos: ['defenses_2025'] },
    );

    expect((await assistant.ask('Houve defesas?')).status).toBe('answered');
  });

  it('ASST-06 lists the available topics when the question fits none', async () => {
    assistant.languageModel.reply({ tema: 'nenhum' });

    const answer = await assistant.ask('Os laboratórios são bons?');

    expect(answer).toMatchObject({
      status: 'unknownTopic',
      text: INCONCLUSIVE,
      topic: null,
      facts: [],
    });
    expect(answer.availableTopics).toHaveLength(10);
    expect(answer.availableTopics).toContain('Estágio');
    expect(assistant.languageModel.requests).toHaveLength(1);
  });

  it('ASST-10 keeps the text of the action plans out of the prompts', async () => {
    assistant.repositories.coordination.courseCoordinationData.push(
      makeCourseCoordinationData({
        ...NO_COORDINATION,
        courseId,
        year: 2024,
        academicActionPlans: 'Reunir a professora Ana Prado',
      }),
    );
    assistant.languageModel.reply(
      { tema: 'coordenacao' },
      { texto: 'há plano de ação.', fatos: ['actionPlans_2024'] },
    );

    await assistant.ask('Existe plano de ação?');

    const prompts = JSON.stringify(assistant.languageModel.requests);
    expect(prompts).toContain('há plano de ação em 1 dos 1 semestres');
    expect(prompts).not.toMatch(/Ana Prado|Reunir/);
  });
});
