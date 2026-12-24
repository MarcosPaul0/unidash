import type { Semester } from '@/domain/entities/course-data';

/** Um valor agregado. Só número ou booleano: nome e texto livre não cabem. */
export interface FieldValue {
  /** Para o modelo: em inglês, com o termo oficial ("tccDefenses_defesas"). */
  name: string;
  /** Id próprio, quando ele não depende do período. */
  id?: string;
  /** Reúne valores no resultado do modelo: { "byIngressYear": { "2020": 26 } }. */
  group?: string;
  /** Ano de que o valor fala, quando não é o do registro: o de ingresso. */
  subjectYear?: number;
  /** Para a tela, em português. */
  label: string;
  value: number | boolean;
  unit?: '%' | 'dias' | 'horas';
  /** Média, taxa ou contagem de pessoas distintas: somar dois anos dá errado. */
  isNotAdditive?: boolean;
}

export interface CategoryRecord {
  year: number;
  /** Só quando os registros vêm separados por semestre. */
  semester?: Semester;
  semesters: Semester[];
  values: FieldValue[];
  /** Em inglês: partes da categoria sem registro no período. */
  missingData?: string[];
  /** Só em fotos, como a contagem de alunos ativos. */
  snapshot?: 'most recent' | 'past, not the current situation';
}

/** Valores de um período inteiro, como a janela do 2.16. */
export interface PeriodValues {
  /** Para o modelo, em inglês. */
  period: string;
  /** Para a tela, em português. */
  periodLabel: string;
  values: FieldValue[];
  /** Em inglês: o que o modelo precisa saber para não ler errado. */
  notes?: string[];
}

export interface CriterionRequirement {
  /** Para a tela, em português. */
  text: string;
  textInEnglish: string;
  /** Vazio quando o sistema não tem dado nenhum sobre ela. */
  supportedBy?: string[];
}

/** Um indicador do instrumento de avaliação do INEP. */
export interface Criterion {
  indicator: string;
  /** Em inglês, como o texto. */
  subject: string;
  text: string;
  /** Tools com os dados que apoiam as exigências. */
  relatedTools: string[];
  requirements: CriterionRequirement[];
  limitation?: string;
}

/** Conceito do 2.16 calculado pelo código. */
export interface Concept {
  value: number;
  /** Faltam anos na janela: o conceito é um piso. */
  isMinimum: boolean;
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
  currentYear: number;
  /** Acrescenta os anos juntos. Sem isso, vale o registro mais recente. */
  includePeriodTotal: boolean;
  /** Só para a tool que tem `indicators`. */
  indicator?: string;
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
  periodValues: PeriodValues[];
  concept?: Concept;
  criterion?: Criterion;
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
  /** Para a tela, em português. */
  abstract readonly label: string;
  /** Em inglês: é o que o modelo lê para escolher a tool. */
  abstract readonly description: string;
  /** Indicadores que a tool aceita, no lugar dos filtros de período. */
  readonly indicators?: string[];

  abstract run(request: ToolRequest): Promise<ToolResult>;
}
