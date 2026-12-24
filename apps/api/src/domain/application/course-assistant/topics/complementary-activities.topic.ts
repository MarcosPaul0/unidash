import { Injectable } from '@nestjs/common';
import { CourseExtensionActivitiesData } from '@/domain/entities/course-extension-activities-data';
import { CourseExtensionComplementaryActivitiesData } from '@/domain/entities/course-extension-complementary-activities-data';
import { CourseSearchComplementaryActivitiesData } from '@/domain/entities/course-search-complementary-activities-data';
import { CourseTeachingComplementaryActivitiesData } from '@/domain/entities/course-teaching-complementary-activities-data';
import { CourseTeachingComplementaryActivitiesDataRepository } from '../../repositories/course-teaching-complementary-activities-data-repository';
import { CourseSearchComplementaryActivitiesDataRepository } from '../../repositories/course-search-complementary-activities-data-repository';
import { CourseExtensionComplementaryActivitiesDataRepository } from '../../repositories/course-extension-complementary-activities-data-repository';
import { CourseExtensionActivitiesDataRepository } from '../../repositories/course-extension-activities-data-repository';
import type { TopicFact } from '../assistant-topic';
import {
  EXTENSION_ACTIVITIES,
  EXTENSION_COMPLEMENTARY_ACTIVITIES,
  SEARCH_ACTIVITIES,
  TEACHING_ACTIVITIES,
} from './labels';
import { describeLargest, rank, sumOf, yearFact } from './topic-facts';
import { YearlyTopic } from './yearly-topic';

type Sources = {
  teaching: CourseTeachingComplementaryActivitiesData[];
  search: CourseSearchComplementaryActivitiesData[];
  extensionComplementary: CourseExtensionComplementaryActivitiesData[];
  extension: CourseExtensionActivitiesData[];
};

@Injectable()
export class ComplementaryActivitiesTopic extends YearlyTopic<Sources> {
  readonly id = 'atividades_complementares';
  readonly label = 'Atividades complementares';
  readonly indicator = '1.10';
  readonly description =
    'indicador 1.10; atividades complementares, extensão e pesquisa feitas pelos alunos: tipos e volume';
  readonly criterion =
    'As atividades complementares estão institucionalizadas e consideram carga horária, diversidade de atividades e de formas de aproveitamento, aderência à formação do discente e mecanismos exitosos de gestão.';
  protected readonly requirements = [
    {
      text: 'atividades complementares institucionalizadas',
      supportedBy: [
        'teaching',
        'search',
        'extensionComplementary',
        'extension',
      ],
    },
    {
      text: 'diversidade de atividades',
      supportedBy: [
        'teaching',
        'search',
        'extensionComplementary',
        'extension',
      ],
    },
    { text: 'carga horária', supportedBy: [] },
    { text: 'formas de aproveitamento', supportedBy: [] },
    { text: 'aderência à formação do discente', supportedBy: [] },
    { text: 'mecanismos exitosos de gestão', supportedBy: [] },
  ];

  constructor(
    private teachingRepository: CourseTeachingComplementaryActivitiesDataRepository,
    private searchRepository: CourseSearchComplementaryActivitiesDataRepository,
    private extensionComplementaryRepository: CourseExtensionComplementaryActivitiesDataRepository,
    private extensionRepository: CourseExtensionActivitiesDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    const [teaching, search, extensionComplementary, extension] =
      await Promise.all([
        this.teachingRepository.findForIndicators(courseId),
        this.searchRepository.findForIndicators(courseId),
        this.extensionComplementaryRepository.findForIndicators(courseId),
        this.extensionRepository.findForIndicators(courseId),
      ]);

    return { teaching, search, extensionComplementary, extension };
  }

  protected factsOf(year: number, sources: Sources): TopicFact[] {
    return [
      groupFact(
        'teaching',
        'atividades de ensino',
        year,
        sources.teaching,
        TEACHING_ACTIVITIES,
      ),
      groupFact(
        'search',
        'atividades de pesquisa',
        year,
        sources.search,
        SEARCH_ACTIVITIES,
      ),
      groupFact(
        'extensionComplementary',
        'atividades complementares de extensão',
        year,
        sources.extensionComplementary,
        EXTENSION_COMPLEMENTARY_ACTIVITIES,
      ),
      groupFact(
        'extension',
        'atividades de extensão',
        year,
        sources.extension,
        EXTENSION_ACTIVITIES,
      ),
    ].filter((fact) => fact !== null);
  }
}

function groupFact<Key extends string>(
  kind: string,
  group: string,
  year: number,
  records: Record<NoInfer<Key>, number>[],
  labels: Record<Key, string>,
): TopicFact | null {
  if (records.length === 0) {
    return null;
  }

  const types = rank(
    (Object.keys(labels) as Key[]).map((key) => ({
      label: labels[key],
      count: sumOf(records, (record) => record[key]),
    })),
  );
  const total = sumOf(types, (type) => type.count);
  const detail =
    types.length > 0
      ? ` em ${types.length} tipos, sendo os maiores: ${describeLargest(types)}`
      : '';

  return yearFact(
    kind,
    year,
    total,
    `Em ${year} houve ${total} registros de ${group}${detail}`,
  );
}
