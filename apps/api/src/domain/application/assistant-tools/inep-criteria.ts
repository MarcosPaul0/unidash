import type { AssistantRequirement } from './assistant-answer';
import type { Criterion, ToolResult } from './assistant-tool';
import { valuesWithIds } from './tool-result';

const ACTIVITIES = [
  'teaching_ensino',
  'research_pesquisa',
  'culturalAndRepresentation',
  'extension_extensao',
];

/**
 * Critérios do instrumento de reconhecimento de curso do INEP (2017-10).
 * `supportedBy` aponta para o `name` ou o `group` de campos das tools.
 */
export const INEP_CRITERIA: Criterion[] = [
  {
    indicator: '1.7',
    subject: 'internship (estágio)',
    text: 'The internship is institutionalized, with adequate workload, a suitable advisor/student ratio, coordination and supervision, agreements, integration between education and work, and dialogue with the internship environments.',
    relatedTools: ['get_internships'],
    requirements: [
      {
        text: 'estágio institucionalizado',
        textInEnglish: 'institutionalized internship',
        supportedBy: ['internships_estagios'],
      },
      {
        text: 'relação entre orientadores e alunos',
        textInEnglish: 'ratio between advisors and students',
        supportedBy: ['distinctAdvisors_orientadores'],
      },
      { text: 'carga horária adequada', textInEnglish: 'adequate workload' },
      {
        text: 'coordenação e supervisão',
        textInEnglish: 'coordination and supervision',
      },
      { text: 'convênios', textInEnglish: 'agreements with companies' },
      {
        text: 'integração entre ensino e mundo do trabalho',
        textInEnglish: 'integration between education and work',
      },
      {
        text: 'interlocução com os ambientes de estágio',
        textInEnglish: 'dialogue with the internship environments',
      },
    ],
    limitation: 'A duração em dias não mostra a carga horária.',
  },
  {
    indicator: '1.10',
    subject: 'complementary activities (atividades complementares)',
    text: 'Complementary activities are institutionalized and consider workload, diversity of activities and of ways of crediting them, adherence to the education of the student and successful management mechanisms.',
    relatedTools: ['get_student_activities'],
    requirements: [
      {
        text: 'atividades complementares institucionalizadas',
        textInEnglish: 'institutionalized complementary activities',
        supportedBy: ACTIVITIES,
      },
      {
        text: 'diversidade de atividades',
        textInEnglish: 'diversity of activities',
        supportedBy: ACTIVITIES,
      },
      { text: 'carga horária', textInEnglish: 'workload' },
      { text: 'formas de aproveitamento', textInEnglish: 'ways of crediting' },
      {
        text: 'aderência à formação do discente',
        textInEnglish: 'adherence to the education of the student',
      },
      {
        text: 'mecanismos exitosos de gestão',
        textInEnglish: 'successful management mechanisms',
      },
    ],
  },
  {
    indicator: '1.11',
    subject: 'completion work (TCC)',
    text: 'The completion work (TCC) is institutionalized and considers workload, forms of presentation, advising and coordination, updated manuals and an institutional repository.',
    relatedTools: ['get_completion_work'],
    requirements: [
      {
        text: 'TCC institucionalizado',
        textInEnglish: 'institutionalized TCC',
        supportedBy: ['tccEnrollments_matriculas'],
      },
      {
        text: 'formas de apresentação',
        textInEnglish: 'forms of presentation',
        supportedBy: ['tccDefenses_defesas'],
      },
      { text: 'carga horária', textInEnglish: 'workload' },
      {
        text: 'orientação e coordenação',
        textInEnglish: 'advising and coordination',
      },
      { text: 'manuais de apoio', textInEnglish: 'support manuals' },
      {
        text: 'repositório institucional',
        textInEnglish: 'institutional repository',
      },
    ],
    limitation: 'As orientações por docente não são usadas nesta resposta.',
  },
  {
    indicator: '1.12',
    subject: 'student support (apoio ao discente)',
    text: 'Student support includes welcoming and retention, accessibility, tutoring (monitoria), leveling, non-mandatory internships, psychopedagogical support, academic centers or exchange programs, and other successful actions.',
    relatedTools: ['get_student_activities'],
    requirements: [
      {
        text: 'monitoria',
        textInEnglish: 'tutoring',
        supportedBy: ['tutoring_monitoria'],
      },
      {
        text: 'acolhimento e permanência',
        textInEnglish: 'welcoming and retention',
        supportedBy: ['sponsorshipOfNewStudents_apadrinhamento'],
      },
      {
        text: 'centros acadêmicos ou intercâmbios',
        textInEnglish: 'academic centers or exchange programs',
        supportedBy: ['studentRepresentation_representacaoEstudantil'],
      },
      {
        text: 'acessibilidade metodológica e instrumental',
        textInEnglish: 'methodological and instrumental accessibility',
      },
      { text: 'nivelamento', textInEnglish: 'leveling' },
      {
        text: 'acompanhamento de estágios não obrigatórios',
        textInEnglish: 'follow-up of non-mandatory internships',
      },
      {
        text: 'apoio psicopedagógico',
        textInEnglish: 'psychopedagogical support',
      },
      {
        text: 'outras ações exitosas ou inovadoras',
        textInEnglish: 'other successful or innovative actions',
      },
    ],
  },
  {
    indicator: '1.20',
    subject: 'number of vacancies (vagas)',
    text: 'The number of vacancies is based on periodic quantitative and qualitative studies and on surveys with the academic community, which prove that it suits the teaching staff and the infrastructure.',
    relatedTools: ['get_admissions', 'get_active_students'],
    requirements: [
      {
        text: 'adequação ao corpo docente',
        textInEnglish: 'suitability to the teaching staff',
        supportedBy: ['activeStudentsPerActiveTeacher'],
      },
      {
        text: 'estudos quantitativos e qualitativos',
        textInEnglish: 'quantitative and qualitative studies',
      },
      { text: 'estudos periódicos', textInEnglish: 'periodic studies' },
      {
        text: 'pesquisas com a comunidade acadêmica',
        textInEnglish: 'surveys with the academic community',
      },
      {
        text: 'adequação à infraestrutura',
        textInEnglish: 'suitability to the infrastructure',
      },
    ],
    limitation:
      'Procura alta não prova que existam estudos sobre o número de vagas.',
  },
  {
    indicator: '2.1',
    subject: 'structuring teaching core (NDE)',
    text: 'The NDE has at least 5 teachers with minimum work regime and degrees, includes the coordinator, and works on following up and updating the pedagogical project (PPC).',
    relatedTools: ['get_coordination'],
    requirements: [
      {
        text: 'atuação do NDE no acompanhamento do PPC',
        textInEnglish: 'work of the NDE on the PPC',
        supportedBy: ['ndeMeetings', 'semestersWithNdeMeetings'],
      },
      {
        text: 'NDE com no mínimo 5 docentes',
        textInEnglish: 'NDE with at least 5 teachers',
      },
      { text: 'regime de trabalho do NDE', textInEnglish: 'work regime' },
      { text: 'titulação do NDE', textInEnglish: 'degrees of the NDE' },
      {
        text: 'coordenador como integrante do NDE',
        textInEnglish: 'coordinator as a member of the NDE',
      },
    ],
    limitation: 'O registro de uma reunião não mostra a pauta.',
  },
  {
    indicator: '2.3',
    subject: 'course coordinator (coordenador)',
    text: 'The work of the coordinator follows the pedagogical project (PPC), meets the demand, is represented in the higher boards, follows a documented action plan, has public performance indicators and favors the integration of the teaching staff.',
    relatedTools: ['get_coordination'],
    requirements: [
      {
        text: 'atendimento à demanda',
        textInEnglish: 'meeting the demand',
        supportedBy: [
          'serviceRequestsBySystem_atendimentos',
          'serviceRequestsByEmail_atendimentos',
          'resolutionActions_resolucoes',
          'administrativeDecisions',
        ],
      },
      {
        text: 'representatividade nos colegiados superiores',
        textInEnglish: 'representation in the higher boards',
        supportedBy: [
          'boardOfDirectorsMeetings',
          'undergraduateChamberMeetings',
        ],
      },
      {
        text: 'plano de ação documentado',
        textInEnglish: 'documented action plan',
        supportedBy: ['hasActionPlan_planoDeAcao'],
      },
      {
        text: 'atuação de acordo com o PPC',
        textInEnglish: 'work that follows the PPC',
      },
      {
        text: 'indicadores públicos de desempenho da coordenação',
        textInEnglish: 'public performance indicators',
      },
      {
        text: 'integração do corpo docente',
        textInEnglish: 'integration of the teaching staff',
      },
    ],
    limitation: 'O conteúdo dos planos de ação não é analisado.',
  },
  {
    indicator: '2.12',
    subject: 'course council (colegiado)',
    text: 'The course council is institutionalized and representative, meets periodically, records its decisions, has a flow and a system to forward them, and evaluates its own performance.',
    relatedTools: ['get_coordination'],
    requirements: [
      {
        text: 'colegiado institucionalizado',
        textInEnglish: 'institutionalized council',
        supportedBy: ['courseCouncilMeetings_colegiado'],
      },
      {
        text: 'reuniões periódicas do colegiado',
        textInEnglish: 'periodic meetings',
        supportedBy: ['courseCouncilMeetings_colegiado'],
      },
      {
        text: 'representatividade do colegiado',
        textInEnglish: 'representativeness',
      },
      {
        text: 'registro das reuniões e decisões',
        textInEnglish: 'records of meetings and decisions',
      },
      {
        text: 'fluxo de encaminhamento das decisões',
        textInEnglish: 'flow to forward decisions',
      },
      {
        text: 'sistema de suporte ao colegiado',
        textInEnglish: 'support system',
      },
      {
        text: 'avaliação do desempenho do colegiado',
        textInEnglish: 'evaluation of its performance',
      },
    ],
    limitation: 'O registro de uma reunião não mostra a pauta.',
  },
  {
    indicator: '2.16',
    subject: 'teacher productions (produção docente)',
    text: 'Grade (conceito) 5: at least 50% of the teachers with 9 or more productions in the last 3 years. Grade 4: 7 or more. Grade 3: 4 or more. Grade 2: 1 or more. Otherwise, grade 1. The system calculates this grade: calculatedGrade_conceito.',
    relatedTools: ['get_teacher_productions'],
    requirements: [
      {
        text: 'pelo menos metade dos docentes com produção nos últimos 3 anos',
        textInEnglish:
          'at least half of the teachers with productions in the last 3 years',
        supportedBy: ['teachersAtTheGradeCut'],
      },
    ],
  },
];

/** O estado de cada exigência, conforme o catálogo e não o modelo. */
export function resolveRequirements(results: ToolResult[]): {
  requirements: AssistantRequirement[];
  limitations: string[];
} {
  const criteria = results.flatMap(({ criterion }) => criterion ?? []);
  const requirements = criteria.flatMap((criterion) => {
    const values = results
      .filter(({ tool }) => criterion.relatedTools.includes(tool))
      .flatMap(valuesWithIds);

    return criterion.requirements.map(({ text, supportedBy = [] }) => {
      const related = values.filter(
        ({ field: { name, group } }) =>
          supportedBy.includes(name) ||
          (group !== undefined && supportedBy.includes(group)),
      );
      const supporting = related.filter(({ field }) => Number(field.value) > 0);

      if (supporting.length > 0) {
        return {
          text,
          status: 'evidence' as const,
          valueIds: supporting.map(({ id }) => id),
        };
      }

      return {
        text,
        // Registro zerado não é o mesmo que falta de registro.
        status:
          related.length > 0 ? ('noEvidence' as const) : ('noData' as const),
        valueIds: related.map(({ id }) => id),
      };
    });
  });
  const missing = requirements
    .filter(({ status }) => status === 'noData')
    .map(({ text }) => text);

  return {
    requirements,
    limitations: [
      ...(missing.length > 0
        ? [`O sistema não tem dados sobre: ${missing.join('; ')}.`]
        : []),
      ...new Set(criteria.flatMap(({ limitation }) => limitation ?? [])),
    ],
  };
}
