import type { Semester } from '@/domain/entities/course-data';
import {
  AssistantTool,
  type CategoryRecord,
  type FieldValue,
  type PeriodValues,
  type ToolFilters,
  type ToolRequest,
  type ToolResult,
} from '../assistant-tool';

export interface PeriodRecord {
  year: number;
  semester: Semester;
}

/** Tool cujos registros têm ano e semestre. */
export abstract class CategoryTool<
  Source extends PeriodRecord,
> extends AssistantTool {
  protected abstract readonly category: string;

  protected abstract load(courseId: string): Promise<Source[]>;

  /** Os campos de um grupo de registros, que nunca vem vazio. */
  protected abstract valuesOf(
    records: Source[],
    groupBy: ToolRequest['groupBy'],
  ): FieldValue[];

  /** Os registros que valem num grupo; uma foto fica só com a mais recente. */
  protected pickFrom(records: Source[]): Source[] {
    return records;
  }

  /** Partes da categoria sem registro no grupo: ausência não é zero. */
  protected missingDataOf?(records: Source[]): string[];

  /** Acrescenta o que não é de um registro só. */
  protected complete?(
    result: ToolResult,
    sources: { all: Source[]; used: Source[] },
    request: ToolRequest,
  ): ToolResult | Promise<ToolResult>;

  async run(request: ToolRequest): Promise<ToolResult> {
    const { courseId, filters, groupBy } = request;
    const all = await this.load(courseId);
    const matching = all.filter((source) => matches(source, filters));
    const isFallback = matching.length === 0 && all.length > 0;
    const used = isFallback ? all : matching;

    const result: ToolResult = {
      tool: this.name,
      category: this.category,
      label: this.label,
      yearsWithRecords: yearsOf(all).reverse(),
      records: this.group(used, groupBy),
      periodValues: request.includePeriodTotal ? this.summarize(used) : [],
      isFallback,
      omittedYears: [],
      limitations: this.limitationsOf(all, isFallback),
    };

    return this.complete?.(result, { all, used }, request) ?? result;
  }

  /** Todos os anos juntos, recalculados da origem: nunca média de médias. */
  protected summarize(sources: Source[]): PeriodValues[] {
    const years = yearsOf(sources);

    return years.length > 1
      ? [
          {
            period: `${years.at(-1)} to ${years[0]}, all years together`,
            periodLabel: `${years.at(-1)} a ${years[0]}`,
            // Por semestre porque a taxa de um ano não vale para todos.
            values: this.valuesOf(sources, 'semester'),
          },
        ]
      : [];
  }

  private group(
    sources: Source[],
    groupBy: ToolRequest['groupBy'],
  ): CategoryRecord[] {
    return yearsOf(sources).flatMap((year) => {
      const ofYear = sources.filter((source) => source.year === year);

      if (groupBy === 'year') {
        const picked = this.pickFrom(ofYear);

        return [
          {
            year,
            semesters: semestersOf(picked),
            ...this.describe(picked, groupBy),
          },
        ];
      }

      return semestersOf(ofYear)
        .reverse()
        .map((semester) => ({
          year,
          semester,
          semesters: [semester],
          ...this.describe(
            ofYear.filter((source) => source.semester === semester),
            groupBy,
          ),
        }));
    });
  }

  private describe(records: Source[], groupBy: ToolRequest['groupBy']) {
    return {
      values: this.valuesOf(records, groupBy),
      missingData: this.missingDataOf?.(records),
    };
  }

  private limitationsOf(all: Source[], isFallback: boolean) {
    if (all.length === 0) {
      return [`Não há registros de "${this.label}".`];
    }

    return isFallback
      ? [
          `Não há registros de "${this.label}" no período pedido. Os dados mostrados são dos anos que existem.`,
        ]
      : [];
  }
}

function matches(
  { year, semester }: PeriodRecord,
  filters: ToolFilters,
): boolean {
  return (
    year >= (filters.yearFrom ?? -Infinity) &&
    year <= (filters.yearTo ?? Infinity) &&
    (!filters.semester || semester === filters.semester)
  );
}

function semestersOf(sources: PeriodRecord[]) {
  return [...new Set(sources.map(({ semester }) => semester))].sort();
}

/** Do mais recente para o mais antigo. */
function yearsOf(sources: PeriodRecord[]) {
  return [...new Set(sources.map(({ year }) => year))].sort((a, b) => b - a);
}
