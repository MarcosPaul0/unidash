import { Injectable } from '@nestjs/common';
import { extractAskedYears, joinList } from '../course-assistant/years';
import type { ToolFilters, ToolResult } from './assistant-tool';
import { AssistantToolCatalog } from './assistant-tool-catalog';
import type { PlannedCall } from './tool-planner';
import { toModelJson } from './tool-result';

/** Cabe em 8192 tokens com as regras, o raciocínio e a resposta. */
const MAX_RESULTS_LENGTH = 12_000;

/** "1º semestre", "2024/1", "2024.2". */
const SEMESTER = /semestre|(?<!\d)\d{4}[/.][12](?!\d)/i;

/** "Desde 2022", "até 2023". */
const OPEN_RANGE = /(?<!\p{L})(?:desde|a partir de|até|antes de|depois de|após)(?!\p{L})/iu;

/** A pergunta trata de vários anos em conjunto, mesmo sem citar quais. */
const SEVERAL_YEARS =
  /(?:todos os|últimos|vários|cada um dos)\s(?:\S+\s)?anos|ao longo d|ao todo|no total|somando|média geral|histórico/iu;

interface RunContext {
  question: string;
  courseId: string;
  currentYear: number;
}

/** Executa as tools escolhidas, só com os filtros que a pergunta sustenta. */
@Injectable()
export class ToolRunner {
  constructor(private catalog: AssistantToolCatalog) {}

  async run(
    calls: PlannedCall[],
    { question, courseId, currentYear }: RunContext,
  ): Promise<ToolResult[]> {
    const askedYears = extractAskedYears(question, currentYear);
    const citesSemester = SEMESTER.test(question);

    const period = {
      courseId,
      groupBy: citesSemester ? ('semester' as const) : ('year' as const),
      currentYear,
      includePeriodTotal:
        SEVERAL_YEARS.test(question) ||
        askedYears.length > 1 ||
        (askedYears.length === 1 && OPEN_RANGE.test(question)),
    };

    const criteria = await Promise.all(
      this.catalog.tools
        .filter(({ indicators }) => indicators)
        .flatMap((tool) => {
          const indicators = calls
            .filter((call) => call.tool === tool.name)
            .map(({ indicator }) => indicator);

          return [...new Set(indicators)].map((indicator) =>
            tool.run({ ...period, filters: {}, indicator }),
          );
        }),
    );
    // O critério só diz algo com os dados que apoiam as exigências dele.
    const relatedCalls = criteria
      .flatMap(({ criterion }) => criterion?.relatedTools ?? [])
      .filter((name) => !calls.some(({ tool }) => tool === name))
      .map((tool): PlannedCall => ({ tool }));

    const results = await Promise.all(
      this.catalog.tools.flatMap((tool) => {
        if (tool.indicators) {
          return [];
        }

        const filters = [...calls, ...relatedCalls]
          .filter((call) => call.tool === tool.name)
          .map((call) => supportedFilters(call, askedYears, citesSemester));

        return filters.length > 0
          ? [
              tool.run({ ...period, filters: filters.reduce(mergeFilters) }),
            ]
          : [];
      }),
    );

    return limitLength([...criteria, ...results]);
  }
}

/** O modelo inventa anos: só vale o que está na pergunta. */
function supportedFilters(
  { yearFrom, yearTo, semester }: PlannedCall,
  askedYears: number[],
  citesSemester: boolean,
): ToolFilters {
  const asked = (year?: number) =>
    year !== undefined && askedYears.includes(year) ? year : undefined;
  const [from, to] = [asked(yearFrom), asked(yearTo)];
  const isInverted = from !== undefined && to !== undefined && from > to;

  return {
    yearFrom: isInverted ? to : from,
    yearTo: isInverted ? from : to,
    semester: citesSemester ? semester : undefined,
  };
}

/** Duas chamadas da mesma tool viram uma, que cobre as duas. */
function mergeFilters(a: ToolFilters, b: ToolFilters): ToolFilters {
  const both = (
    x: number | undefined,
    y: number | undefined,
    pick: (...values: number[]) => number,
  ) => (x === undefined || y === undefined ? undefined : pick(x, y));

  return {
    yearFrom: both(a.yearFrom, b.yearFrom, Math.min),
    yearTo: both(a.yearTo, b.yearTo, Math.max),
    semester: a.semester === b.semester ? a.semester : undefined,
  };
}

/** Tira o ano mais antigo do maior resultado até caber; o mais recente fica. */
function limitLength(results: ToolResult[]): ToolResult[] {
  const sizes = results.map((result) => toModelJson(result).length);
  const total = sizes.reduce((sum, size) => sum + size, 0);
  const largest = results
    .map((result, index) => ({ result, index, size: sizes[index] }))
    .filter(({ result }) => oldestYear(result) !== result.records.at(0)?.year)
    .sort((a, b) => b.size - a.size)
    .at(0);

  if (total <= MAX_RESULTS_LENGTH || !largest) {
    return results.map(describeOmission);
  }

  const omitted = oldestYear(largest.result)!;

  return limitLength(
    results.map((result, index) =>
      index === largest.index
        ? {
            ...result,
            records: result.records.filter(({ year }) => year !== omitted),
            omittedYears: [omitted, ...result.omittedYears].sort(
              (a, b) => a - b,
            ),
          }
        : result,
    ),
  );
}

function oldestYear({ records }: ToolResult) {
  return records.at(-1)?.year;
}

function describeOmission(result: ToolResult): ToolResult {
  return result.omittedYears.length === 0
    ? result
    : {
        ...result,
        limitations: [
          ...result.limitations,
          `Os dados de "${result.label}" de ${joinList(result.omittedYears)} não foram usados na resposta.`,
        ],
      };
}
