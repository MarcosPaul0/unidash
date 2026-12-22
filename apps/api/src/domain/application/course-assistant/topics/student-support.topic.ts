import { Injectable } from '@nestjs/common';
import { CourseExtensionComplementaryActivitiesData } from '@/domain/entities/course-extension-complementary-activities-data';
import { CourseTeachingComplementaryActivitiesData } from '@/domain/entities/course-teaching-complementary-activities-data';
import { CourseTeachingComplementaryActivitiesDataRepository } from '../../repositories/course-teaching-complementary-activities-data-repository';
import { CourseExtensionComplementaryActivitiesDataRepository } from '../../repositories/course-extension-complementary-activities-data-repository';
import type { TopicFact } from '../assistant-topic';
import { sumOf, yearFact } from './topic-facts';
import { YearlyTopic } from './yearly-topic';

type Sources = {
  teaching: CourseTeachingComplementaryActivitiesData[];
  extensionComplementary: CourseExtensionComplementaryActivitiesData[];
};

@Injectable()
export class StudentSupportTopic extends YearlyTopic<Sources> {
  readonly id = 'apoio_discente';
  readonly label = 'Apoio ao discente';
  readonly indicator = '1.12';
  readonly description =
    'indicador 1.12; apoio ao estudante: monitoria, acolhimento, representação estudantil';
  readonly criterion =
    'O apoio ao discente contempla acolhimento e permanência, acessibilidade, monitoria, nivelamento, estágios não obrigatórios, apoio psicopedagógico, centros acadêmicos ou intercâmbios e outras ações exitosas.';
  protected readonly requirements = [
    { text: 'monitoria', supportedBy: ['monitoring'] },
    { text: 'acolhimento e permanência', supportedBy: ['sponsorship'] },
    {
      text: 'centros acadêmicos ou intercâmbios',
      supportedBy: ['representation'],
    },
    { text: 'acessibilidade metodológica e instrumental', supportedBy: [] },
    { text: 'nivelamento', supportedBy: [] },
    { text: 'acompanhamento de estágios não obrigatórios', supportedBy: [] },
    { text: 'apoio psicopedagógico', supportedBy: [] },
    { text: 'outras ações exitosas ou inovadoras', supportedBy: [] },
  ];

  constructor(
    private teachingRepository: CourseTeachingComplementaryActivitiesDataRepository,
    private extensionComplementaryRepository: CourseExtensionComplementaryActivitiesDataRepository,
  ) {
    super();
  }

  protected async load(courseId: string) {
    const [teaching, extensionComplementary] = await Promise.all([
      this.teachingRepository.findForIndicators(courseId),
      this.extensionComplementaryRepository.findForIndicators(courseId),
    ]);

    return { teaching, extensionComplementary };
  }

  protected factsOf(
    year: number,
    { teaching, extensionComplementary }: Sources,
  ): TopicFact[] {
    const facts: TopicFact[] = [];

    if (teaching.length > 0) {
      const monitoring = sumOf(teaching, (data) => data.subjectMonitoring);
      const sponsorship = sumOf(
        teaching,
        (data) => data.sponsorshipOfNewStudents,
      );

      facts.push(
        yearFact(
          'monitoring',
          year,
          monitoring,
          `Em ${year} houve ${monitoring} registros de monitoria`,
        ),
        yearFact(
          'sponsorship',
          year,
          sponsorship,
          `Em ${year} houve ${sponsorship} registros de apadrinhamento de ingressantes`,
        ),
      );
    }

    if (extensionComplementary.length > 0) {
      const representation = sumOf(
        extensionComplementary,
        (data) => data.studentRepresentation,
      );

      facts.push(
        yearFact(
          'representation',
          year,
          representation,
          `Em ${year} houve ${representation} registros de representação estudantil`,
        ),
      );
    }

    return facts;
  }
}
