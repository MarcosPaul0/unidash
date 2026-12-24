import type {
  CourseChoiceReason,
  CurrentEducation,
  EnglishProficiencyLevel,
  WorkExpectation,
} from '@repo/shared';

export const TEACHING_ACTIVITIES = {
  electivesDisciplines: 'disciplinas eletivas',
  preparationForTest: 'preparação para o ENADE',
  subjectMonitoring: 'monitoria de disciplinas',
  sponsorshipOfNewStudents: 'apadrinhamento de ingressantes',
  providingTraining: 'ministração de treinamentos',
  coursesInTheArea: 'cursos relacionados à área do curso',
  complementaryCoursesInTheArea: 'cursos complementares à área do curso',
  coursesOutsideTheArea: 'cursos não relacionados à área do curso',
} as const;

export const SEARCH_ACTIVITIES = {
  scientificInitiation: 'iniciação científica',
  developmentInitiation: 'iniciação em desenvolvimento tecnológico',
  publishedArticles: 'artigos publicados em periódicos',
  fullPublishedArticles: 'artigos completos em anais de congressos',
  publishedAbstracts: 'resumos em anais de congressos',
  presentationOfWork: 'apresentações de trabalhos',
  participationInEvents: 'participações em eventos',
} as const;

export const EXTENSION_COMPLEMENTARY_ACTIVITIES = {
  culturalActivities: 'atividades culturais, socialização e integração',
  sportsCompetitions: 'competições esportivas',
  awardsAtEvents: 'premiação em eventos',
  studentRepresentation: 'representação estudantil',
  participationInCollegiateBodies: 'participação em órgãos colegiados',
} as const;

export const EXTENSION_ACTIVITIES = {
  specialProjects: 'projetos especiais',
  participationInCompetitions: 'participação em competições',
  entrepreneurshipAndInnovation: 'empreendedorismo e inovação',
  eventOrganization: 'organização de eventos',
  cultureAndExtensionProjects: 'projetos de cultura e extensão',
  semiannualProjects: 'projeto semestral da universidade',
  externalInternship: 'estágios externos',
  workNonGovernmentalOrganization: 'atuação em organização não governamental',
  juniorCompanies: 'empresas juniores',
  provisionOfServicesWithSelfEmployedWorkers:
    'prestação de serviço com autônomo',
} as const;

export const ENGLISH_LEVELS: Record<EnglishProficiencyLevel, string> = {
  low: 'baixo',
  intermediate: 'intermediário',
  fluent: 'fluente',
};

export const PREVIOUS_EDUCATION: Record<CurrentEducation, string> = {
  technicalInField: 'formação técnica na área do curso',
  technicalOutField: 'formação técnica fora da área do curso',
  higherInField: 'formação superior na área do curso',
  higherOutField: 'formação superior fora da área do curso',
  none: 'nenhuma formação anterior',
};

export const WORK_EXPECTATIONS: Record<WorkExpectation, string> = {
  employmentContract: 'CLT',
  independentContractor: 'PJ',
  undecided: 'não sabe',
  publicSector: 'empresa pública',
  academicCareer: 'área acadêmica',
};

export const COURSE_CHOICE_REASONS: Record<CourseChoiceReason, string> = {
  courseQuality: 'qualidade do curso',
  financialReasons: 'motivos financeiros',
  higherEducationDesire: 'desejo de graduação',
  hobbyRelation: 'hobbies relacionados com o curso',
  sisuPreference: 'mais interessante pelo SISU',
  professionalUpdate: 'atualização profissional',
  notFirstChoice: 'não foi a primeira opção',
  other: 'outro',
};
