import { Injectable } from '@nestjs/common';
import type { CourseExtensionActivitiesData } from '@/domain/entities/course-extension-activities-data';
import type { CourseExtensionComplementaryActivitiesData } from '@/domain/entities/course-extension-complementary-activities-data';
import type { CourseSearchComplementaryActivitiesData } from '@/domain/entities/course-search-complementary-activities-data';
import type { CourseTeachingComplementaryActivitiesData } from '@/domain/entities/course-teaching-complementary-activities-data';
import { CourseExtensionActivitiesDataRepository } from '../../repositories/course-extension-activities-data-repository';
import { CourseExtensionComplementaryActivitiesDataRepository } from '../../repositories/course-extension-complementary-activities-data-repository';
import { CourseSearchComplementaryActivitiesDataRepository } from '../../repositories/course-search-complementary-activities-data-repository';
import { CourseTeachingComplementaryActivitiesDataRepository } from '../../repositories/course-teaching-complementary-activities-data-repository';
import type { FieldValue } from '../assistant-tool';
import { CategoryTool, type PeriodRecord } from './category-tool';
import { sumFields } from './fields';

/** Um registro de uma das quatro tabelas. */
interface Source extends PeriodRecord {
  teaching?: CourseTeachingComplementaryActivitiesData;
  research?: CourseSearchComplementaryActivitiesData;
  extensionComplementary?: CourseExtensionComplementaryActivitiesData;
  extension?: CourseExtensionActivitiesData;
}

const TABLES = [
  'teaching',
  'research',
  'extensionComplementary',
  'extension',
] as const;

@Injectable()
export class StudentActivitiesTool extends CategoryTool<Source> {
  readonly name = 'get_student_activities';
  readonly description =
    'Student activities by type: teaching (including tutoring, monitoria), research (including scientific events), extension, student representation.';
  protected readonly category =
    'student_activities (atividades complementares e de extensão)';
  protected readonly label = 'Atividades dos alunos';

  constructor(
    private teachingRepository: CourseTeachingComplementaryActivitiesDataRepository,
    private researchRepository: CourseSearchComplementaryActivitiesDataRepository,
    private extensionComplementaryRepository: CourseExtensionComplementaryActivitiesDataRepository,
    private extensionRepository: CourseExtensionActivitiesDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string): Promise<Source[]> {
    const tables = await Promise.all([
      this.teachingRepository.findForIndicators(courseId),
      this.researchRepository.findForIndicators(courseId),
      this.extensionComplementaryRepository.findForIndicators(courseId),
      this.extensionRepository.findForIndicators(courseId),
    ]);

    return tables.flatMap((records, index) =>
      records.map((record) => ({
        year: record.year,
        semester: record.semester,
        [TABLES[index]]: record,
      })),
    );
  }

  protected valuesOf(sources: Source[]): FieldValue[] {
    const recordsOf = <Table extends (typeof TABLES)[number]>(table: Table) =>
      sources.flatMap((source) => source[table] ?? []) as NonNullable<
        Source[Table]
      >[];
    const teaching = recordsOf('teaching');
    const research = recordsOf('research');
    const extensionComplementary = recordsOf('extensionComplementary');
    const extension = recordsOf('extension');

    // Tabela sem registro fica de fora: a soma de nada seria zero.
    return [
      ...(teaching.length > 0
        ? sumFields(
            teaching,
            {
              subjectMonitoring: ['tutoring_monitoria', 'Monitoria'],
              sponsorshipOfNewStudents: [
                'sponsorshipOfNewStudents_apadrinhamento',
                'Apadrinhamento de ingressantes',
              ],
              electivesDisciplines: [
                'electiveDisciplines',
                'Disciplinas eletivas',
              ],
              preparationForTest: [
                'preparationForENADE',
                'Preparação para o ENADE',
              ],
              providingTraining: [
                'providingTraining',
                'Ministração de treinamentos',
              ],
              coursesInTheArea: ['coursesInTheArea', 'Cursos na área'],
              complementaryCoursesInTheArea: [
                'complementaryCoursesInTheArea',
                'Cursos complementares à área',
              ],
              coursesOutsideTheArea: [
                'coursesOutsideTheArea',
                'Cursos fora da área',
              ],
            },
            'teaching_ensino',
          )
        : []),
      ...(research.length > 0
        ? sumFields(
            research,
            {
              scientificInitiation: [
                'scientificInitiation_iniciacaoCientifica',
                'Iniciação científica',
              ],
              developmentInitiation: [
                'technologicalInitiation',
                'Iniciação em desenvolvimento tecnológico',
              ],
              publishedArticles: [
                'articlesInJournals',
                'Artigos em periódicos',
              ],
              fullPublishedArticles: [
                'fullPapersInCongresses',
                'Artigos completos em congressos',
              ],
              publishedAbstracts: [
                'abstractsInCongresses',
                'Resumos em congressos',
              ],
              presentationOfWork: [
                'workPresentations',
                'Apresentações de trabalhos',
              ],
              participationInEvents: [
                'participationsInScientificEvents_eventos',
                'Participações em eventos',
              ],
            },
            'research_pesquisa',
          )
        : []),
      ...(extensionComplementary.length > 0
        ? sumFields(
            extensionComplementary,
            {
              culturalActivities: ['culturalActivities', 'Atividades culturais'],
              sportsCompetitions: [
                'sportsCompetitions',
                'Competições esportivas',
              ],
              awardsAtEvents: ['awardsAtEvents', 'Premiações em eventos'],
              studentRepresentation: [
                'studentRepresentation_representacaoEstudantil',
                'Representação estudantil',
              ],
              participationInCollegiateBodies: [
                'participationInCollegiateBodies',
                'Participação em órgãos colegiados',
              ],
            },
            'culturalAndRepresentation',
          )
        : []),
      ...(extension.length > 0
        ? sumFields(
            extension,
            {
              specialProjects: ['specialProjects', 'Projetos especiais'],
              participationInCompetitions: [
                'participationInCompetitions',
                'Participação em competições',
              ],
              entrepreneurshipAndInnovation: [
                'entrepreneurshipAndInnovation',
                'Empreendedorismo e inovação',
              ],
              eventOrganization: ['eventOrganization', 'Organização de eventos'],
              externalInternship: ['externalInternships', 'Estágios externos'],
              cultureAndExtensionProjects: [
                'cultureAndExtensionProjects',
                'Projetos de cultura e extensão',
              ],
              semiannualProjects: ['semiannualProjects', 'Projetos semestrais'],
              workNonGovernmentalOrganization: [
                'workInNGO',
                'Atuação em organização não governamental',
              ],
              juniorCompanies: ['juniorCompanies', 'Empresas juniores'],
              provisionOfServicesWithSelfEmployedWorkers: [
                'servicesWithSelfEmployedWorkers',
                'Prestação de serviço com autônomo',
              ],
            },
            'extension_extensao',
          )
        : []),
    ];
  }

  protected missingDataOf(sources: Source[]) {
    return TABLES.filter((table) => !sources.some((source) => source[table]));
  }
}
