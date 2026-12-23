import type { Semester } from '@/domain/entities/course-data';
import {
  AssistantTool,
  type CategoryRecord,
  type FieldValue,
  type ToolFilters,
  type ToolRequest,
  type ToolResult,
} from '../assistant-tool';

interface PeriodRecord {
  year: number;
  semester: Semester;
}

/** Tool cujos registros têm ano e semestre. */
export abstract class CategoryTool<
  Source extends PeriodRecord,
> extends AssistantTool {
  protected abstract readonly category: string;
  protected abstract readonly label: string;

  protected abstract load(courseId: string): Promise<Source[]>;

  /** Os campos de um grupo de registros, que nunca vem vazio. */
  protected abstract valuesOf(records: Source[]): FieldValue[];

  async run({ courseId, filters, groupBy }: ToolRequest): Promise<ToolResult> {
    const all = await this.load(courseId);
    const matching = all.filter((source) => matches(source, filters));
    const isFallback = matching.length === 0 && all.length > 0;

    return {
      tool: this.name,
      category: this.category,
      label: this.label,
      yearsWithRecords: yearsOf(all).reverse(),
      records: this.group(isFallback ? all : matching, groupBy),
      isFallback,
      omittedYears: [],
      limitations: this.limitationsOf(all, isFallback),
    };
  }

  private group(
    sources: Source[],
    groupBy: ToolRequest['groupBy'],
  ): CategoryRecord[] {
    return yearsOf(sources).flatMap((year) => {
      const ofYear = sources.filter((source) => source.year === year);
      const semesters = [
        ...new Set(ofYear.map(({ semester }) => semester)),
      ].sort();

      if (groupBy === 'year') {
        return [{ year, semesters, values: this.valuesOf(ofYear) }];
      }

      return [...semesters].reverse().map((semester) => ({
        year,
        semester,
        semesters: [semester],
        values: this.valuesOf(
          ofYear.filter((source) => source.semester === semester),
        ),
      }));
    });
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

/** Do mais recente para o mais antigo. */
function yearsOf(sources: PeriodRecord[]) {
  return [...new Set(sources.map(({ year }) => year))].sort((a, b) => b - a);
}

export function sumOf<T>(records: T[], pick: (record: T) => number) {
  return records.reduce((sum, record) => sum + pick(record), 0);
}
