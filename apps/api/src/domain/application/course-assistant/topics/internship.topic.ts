import { Injectable } from '@nestjs/common';
import { CourseInternshipData } from '@/domain/entities/course-internship-data';
import { CourseInternshipDataRepository } from '../../repositories/course-internship-data-repository';
import type { TopicFact } from '../assistant-topic';
import { ratio, sumOf, yearFact } from './topic-facts';
import { YearlyTopic } from './yearly-topic';

type Sources = { internships: CourseInternshipData[] };

@Injectable()
export class InternshipTopic extends YearlyTopic<Sources> {
  readonly id = 'estagio';
  readonly label = 'Estágio';
  readonly indicator = '1.7';
  readonly description =
    'indicador 1.7; estágio supervisionado: quantidade, orientadores, duração';
  readonly criterion =
    'O estágio está institucionalizado, com carga horária adequada, relação orientador/aluno compatível, coordenação e supervisão, convênios, integração entre ensino e trabalho e interlocução com os ambientes de estágio.';
  protected readonly requirements = [
    { text: 'estágio institucionalizado', supportedBy: ['internships'] },
    { text: 'relação entre orientadores e alunos', supportedBy: ['advisors'] },
    { text: 'carga horária adequada', supportedBy: [] },
    { text: 'coordenação e supervisão', supportedBy: [] },
    { text: 'convênios', supportedBy: [] },
    { text: 'integração entre ensino e mundo do trabalho', supportedBy: [] },
    { text: 'interlocução com os ambientes de estágio', supportedBy: [] },
  ];
  protected readonly fixedLimitations = [
    'A duração em dias não mostra a carga horária.',
  ];

  constructor(private internshipRepository: CourseInternshipDataRepository) {
    super();
  }

  protected async load(courseId: string) {
    return {
      internships: await this.internshipRepository.findForIndicators(courseId),
    };
  }

  protected factsOf(year: number, { internships }: Sources): TopicFact[] {
    const total = internships.length;
    const advisors = new Set(internships.map((data) => data.advisorId)).size;
    const averageDays = Math.round(
      sumOf(internships, (data) => data.conclusionTimeInDays) / total,
    );

    return [
      yearFact(
        'internships',
        year,
        total,
        `Em ${year} foram registrados ${total} estágios`,
      ),
      yearFact(
        'advisors',
        year,
        advisors,
        `Em ${year} houve ${advisors} orientadores de estágio distintos, com média de ${ratio(total, advisors)} estágios por orientador`,
      ),
      yearFact(
        'duration',
        year,
        averageDays,
        `Em ${year} os estágios duraram em média ${averageDays} dias`,
      ),
    ];
  }
}
