import { z } from 'zod';
import type { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { FULL_EVALUATION } from './manifest';

const SIZE = FULL_EVALUATION.questions;

const periodFilters = z.strictObject({
  yearFrom: z.int().optional(),
  yearTo: z.int().optional(),
  semester: z.enum(['first', 'second']).optional(),
});

const questionSchema = z.object({
  id: z.string().regex(/^Q\d{2}$/),
  /** As de referência ajustaram o prompt: o relatório as separa. */
  origin: z.enum(['reference', 'control', 'new']),
  category: z.enum([
    'simple',
    'range',
    'multiple',
    'inep',
    'noPeriod',
    'noData',
    'ambiguous',
    'implicitFilter',
  ]),
  question: z.string().trim().min(1),
  /** O que vale responder que não é possível concluir. */
  refusal: z.enum(['expected', 'accepted', 'wrong']),
  /** Sem isso, um semestre no plano foi inventado. */
  citesSemester: z.boolean(),
  expected: z.string().trim().min(1),
  /** Basta um item, com todos os números e anos dele no texto. */
  accepted: z.array(
    z.object({ numbers: z.array(z.number()), years: z.array(z.int()) }),
  ),
  /** Vale qualquer um. Um plano vazio é não chamar nenhuma tool. */
  plans: z
    .array(
      z.array(
        z.object({
          tool: z.string(),
          /** Vale qualquer um, comparado por igualdade. */
          arguments: z
            .array(z.record(z.string(), z.union([z.string(), z.number()])))
            .min(1),
        }),
      ),
    )
    .min(1),
});

export type EvaluationQuestion = z.infer<typeof questionSchema>;
export type AcceptedPlan = EvaluationQuestion['plans'][number];

/** Recusa um gabarito incompleto, e diz em qual pergunta. */
export function parseDataset(
  json: unknown,
  catalog: AssistantToolCatalog,
): EvaluationQuestion[] {
  const items = z.array(z.unknown()).parse(json);

  if (items.length !== SIZE) {
    throw new Error(`O dataset tem ${items.length} perguntas, e não ${SIZE}.`);
  }

  const questions = items.map((item, index) => {
    const parsed = questionSchema.safeParse(item);

    if (!parsed.success) {
      const id = (item as { id?: unknown }).id ?? `nº ${index + 1}`;
      throw new Error(`Pergunta ${String(id)}: ${z.prettifyError(parsed.error)}`);
    }

    return parsed.data;
  });

  questions.forEach((question, index) => {
    const problem = problemOf(question, questions.slice(0, index), catalog);

    if (problem) {
      throw new Error(`Pergunta ${question.id}: ${problem}`);
    }
  });

  return questions;
}

function problemOf(
  { id, question, refusal, accepted, plans }: EvaluationQuestion,
  previous: EvaluationQuestion[],
  catalog: AssistantToolCatalog,
) {
  if (previous.some((other) => other.id === id || other.question === question)) {
    return 'id ou texto repetido';
  }

  if (refusal !== 'expected' && accepted.length === 0) {
    return 'sem valores aceitos';
  }

  const wrongCall = plans.flat().find(({ tool: name, arguments: accepted }) => {
    const tool = catalog.findByName(name);
    const schema = tool?.indicators
      ? z.strictObject({ indicator: z.enum(tool.indicators) })
      : periodFilters;

    return !tool || accepted.some((args) => !schema.safeParse(args).success);
  });

  return wrongCall && `chamada que não existe: ${JSON.stringify(wrongCall)}`;
}

/** As palavras do usuário ao aprovar uma versão do gabarito. */
export interface Approval {
  datasetHash: string;
  date: string;
  words: string;
}

export function assertApproved(approval: Approval | null, datasetHash: string) {
  if (approval?.datasetHash !== datasetHash) {
    throw new Error('Este gabarito ainda não foi aprovado pelo usuário.');
  }
}
