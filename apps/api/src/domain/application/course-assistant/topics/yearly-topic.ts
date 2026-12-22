import {
  AssistantTopic,
  CollectEvidenceRequest,
  TopicEvidence,
  TopicFact,
} from '../assistant-topic';
import { selectPeriod } from './topic-facts';

type YearlySources = Record<string, { year: number }[]>;

export interface ExtraFactsContext<Sources> {
  request: CollectEvidenceRequest;
  years: number[];
  /** Registros dos anos escolhidos. */
  sources: Sources;
}

/** Tema cujos fatos são calculados ano a ano, só onde há registro. */
export abstract class YearlyTopic<
  Sources extends YearlySources,
> extends AssistantTopic {
  protected abstract load(courseId: string): Promise<Sources>;

  /** Recebe só os registros do ano; lista vazia é ausência, não zero. */
  protected abstract factsOf(year: number, sources: Sources): TopicFact[];

  /** Fatos que não são de um ano só. */
  protected extraFacts?(
    context: ExtraFactsContext<Sources>,
  ): Promise<TopicFact[]>;

  async collect(request: CollectEvidenceRequest): Promise<TopicEvidence> {
    const sources = await this.load(request.courseId);
    const { years, missing } = selectPeriod(
      Object.values(sources)
        .flat()
        .map((record) => record.year),
      request.askedYears,
    );

    const facts = years.flatMap((year) =>
      this.factsOf(
        year,
        recordsOf(sources, (record) => record.year === year),
      ),
    );
    const extraFacts = await this.extraFacts?.({
      request,
      years,
      sources: recordsOf(sources, (record) => years.includes(record.year)),
    });

    const allFacts = [...facts, ...(extraFacts ?? [])];
    const limitations = missing.map((year) => `Não há registros de ${year}.`);

    if (allFacts.length === 0 && limitations.length === 0) {
      limitations.push(`Não há registros do tema "${this.label}".`);
    }

    return this.buildEvidence(allFacts, limitations);
  }
}

function recordsOf<Sources extends YearlySources>(
  sources: Sources,
  matches: (record: { year: number }) => boolean,
) {
  return Object.fromEntries(
    Object.entries(sources).map(([name, records]) => [
      name,
      records.filter(matches),
    ]),
  ) as Sources;
}
