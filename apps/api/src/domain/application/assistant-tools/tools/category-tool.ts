import type { Semester } from '@/domain/entities/course-data';
import {
  AssistantTool,
  type FieldValue,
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

  async run({ courseId }: ToolRequest): Promise<ToolResult> {
    const sources = await this.load(courseId);
    const years = [...new Set(sources.map(({ year }) => year))].sort(
      (a, b) => b - a,
    );

    return {
      tool: this.name,
      category: this.category,
      label: this.label,
      yearsWithRecords: [...years].reverse(),
      records: years.map((year) => {
        const ofYear = sources.filter((source) => source.year === year);

        return {
          year,
          semesters: [
            ...new Set(ofYear.map(({ semester }) => semester)),
          ].sort(),
          values: this.valuesOf(ofYear),
        };
      }),
    };
  }
}

export function sumOf<T>(records: T[], pick: (record: T) => number) {
  return records.reduce((sum, record) => sum + pick(record), 0);
}
