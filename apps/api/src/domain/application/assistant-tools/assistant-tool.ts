import type { Semester } from '@/domain/entities/course-data';

/** Um valor agregado. Só número ou booleano: nome e texto livre não cabem. */
export interface FieldValue {
  /** Para o modelo: em inglês, com o termo oficial ("tccDefenses_defesas"). */
  name: string;
  /** Para a tela, em português. */
  label: string;
  value: number | boolean;
}

export interface CategoryRecord {
  year: number;
  /** Só quando os registros vêm separados por semestre. */
  semester?: Semester;
  semesters: Semester[];
  values: FieldValue[];
}

export interface ToolFilters {
  yearFrom?: number;
  yearTo?: number;
  semester?: Semester;
}

export interface ToolRequest {
  courseId: string;
  filters: ToolFilters;
  groupBy: 'year' | 'semester';
}

export interface ToolResult {
  tool: string;
  /** Em inglês, para o modelo. */
  category: string;
  /** Em português, para a tela. */
  label: string;
  yearsWithRecords: number[];
  /** Do mais recente para o mais antigo. */
  records: CategoryRecord[];
  /** O filtro não tinha registros: estes são todos os que existem. */
  isFallback: boolean;
  /** Anos retirados para o resultado caber no contexto do modelo. */
  omittedYears: number[];
  /** Em português, para a tela. */
  limitations: string[];
}

/** Dados de uma categoria. Não conhece a pergunta nem o modelo. */
export abstract class AssistantTool {
  abstract readonly name: string;
  /** Em inglês: é o que o modelo lê para escolher a tool. */
  abstract readonly description: string;

  abstract run(request: ToolRequest): Promise<ToolResult>;
}
