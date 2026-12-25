import type { ToolSelection } from '@/domain/application/assistant-tools/tool-planner';
import { makeCourseQuestionAnswerer } from '../make-course-question-answerer';
import dataset from './dataset.json';
import { parseDataset } from './dataset';
import type { Judgment, SampleAnswer } from './judging';
import { makeExecution } from './make-execution';
import type { RecordedCall } from './ollama-recorder';
import {
  buildReport,
  mcNemar,
  percentile,
  renderReport,
  type ReportInput,
} from './report';
import { type Execution, executionKey } from './run-evaluation';

const ALL = parseDataset(dataset, makeCourseQuestionAnswerer().catalog);
const [S, F]: ToolSelection[] = ['structured_output', 'function_calling'];

const call = (inputTokens: number, outputTokens: number): RecordedCall => ({
  kind: 'writing',
  wallMs: 1,
  status: 200,
  doneReason: 'stop',
  inputTokens,
  outputTokens,
  loadMs: 0,
  promptMs: 0,
  outputMs: 0,
  message: {},
});

interface Case {
  /** Rodadas certas, da primeira em diante. */
  right?: number;
  severe?: boolean;
  change?: Partial<Execution>;
}

/**
 * Uma avaliação das primeiras perguntas do gabarito, com texto e plano
 * certos, e o que cada caso muda.
 */
function makeInput(
  questionCount: number,
  of: (strategy: ToolSelection, index: number) => Case = () => ({}),
): ReportInput {
  const questions = ALL.slice(0, questionCount);
  const judgments: Judgment[] = [];
  const texts: Record<string, string[]> = {};
  const executions = questions.flatMap((question, index) =>
    [S, F].flatMap((strategy) =>
      [1, 2, 3].map((round) => {
        const { right = 3, severe = false, change } = of(strategy, index);
        const [accepted = { numbers: [], years: [] }] = question.accepted;
        const execution = makeExecution({
          round,
          questionId: question.id,
          strategy,
          rawCalls: question.plans[0].map((planned) => ({
            name: planned.tool,
            arguments: planned.arguments[0],
          })),
          text: `Resposta: ${[...accepted.numbers, ...accepted.years].join(' e ')}.`,
          effective: [],
          calls: [call(1_000, 50), call(500, 50)],
          ...change,
        });
        const id = `T${judgments.length}`;
        judgments.push({
          id,
          correct: round <= right,
          complete: true,
          clear: true,
          severeError: severe && round === 1 ? 'falseNumber' : null,
          reason: 'motivo',
        });
        texts[id] = [executionKey(execution)];

        return execution;
      }),
    ),
  );

  return {
    executions,
    questions,
    judgments,
    key: { seed: 1, texts },
    // Vinte respostas iguais às do juiz.
    sample: Array.from({ length: 20 }, (_, index) => {
      const { id, correct, severeError } = judgments[index % judgments.length];

      return { id, correct, severeError: severeError !== null };
    }),
    rounds: 3,
    currentYear: 2026,
    isRehearsal: false,
  };
}

const disagree = (sample: SampleAnswer[] | null, count: number) =>
  sample!.map((answer, index) =>
    index < count ? { ...answer, correct: !answer.correct } : answer,
  );

describe('Strategy report', () => {
  it('EVAL-17 compares latency and tokens only where both were right', () => {
    const { total } = buildReport(
      makeInput(3, (strategy, index) => {
        const latencyMs = [10_000, 20_000, 1][index];

        return strategy === S
          ? { change: { latencyMs } }
          : // A terceira errou depressa: não pode parecer eficiente.
            { right: index === 2 ? 1 : 3, change: { latencyMs: latencyMs * 2 } };
      }),
    );

    expect(total.sharedQuestions).toBe(2);
    expect(total[S].efficiency).toEqual({ latencyMs: 10_000, tokens: 1_600 });
    expect(total[F].efficiency).toEqual({ latencyMs: 20_000, tokens: 1_600 });
  });

  it('EVAL-17 uses the median of the right rounds of each question', () => {
    const input = makeInput(1, () => ({ right: 2 }));
    input.executions
      .filter(({ strategy }) => strategy === S)
      .forEach((execution, index) => {
        execution.latencyMs = [3_000, 5_000, 90_000][index];
      });

    expect(buildReport(input).total[S].efficiency!.latencyMs).toBe(4_000);
  });

  it('EVAL-18 gives 100 to a strategy that is right in everything and cheapest', () => {
    const { total } = buildReport(
      makeInput(2, (strategy) => ({
        change:
          strategy === S
            ? { latencyMs: 5_000 }
            : { latencyMs: 10_000, calls: [call(3_000, 200)] },
      })),
    );

    expect(total[S].index).toBeCloseTo(100);
    // Latência: metade de 15. Tokens: 1600 de 3200, metade de 10.
    expect(total[F].index).toBeCloseTo(100 - 7.5 - 5);
  });

  it('EVAL-18 weighs each part of the index', () => {
    const indexWith = (change: (execution: Execution) => void) => {
      const input = makeInput(4);
      // Uma das 12 execuções: a pergunta ainda é certa em 2 de 3 rodadas.
      change(input.executions[0]);

      return buildReport(input).total[S].index!;
    };

    expect(indexWith(({ rawCalls }) => rawCalls!.pop())).toBeCloseTo(
      100 - 20 / 12,
    );
    expect(
      indexWith((execution) => {
        execution.text = 'Houve muitas defesas.';
      }),
    ).toBeCloseTo(100 - 10 / 12);
    // Sem texto: perde fatos, números, completude e a parte das falhas.
    expect(
      indexWith((execution) => {
        execution.text = null;
        execution.failure = 'rejected';
      }),
    ).toBeCloseTo(100 - (25 + 10 + 5 + 15) / 12);

    const judged = makeInput(4);
    judged.judgments[0].correct = false;
    expect(buildReport(judged).total[S].index).toBeCloseTo(100 - 25 / 12);
  });

  it('EVAL-18 has no index when the two were never right in the same question', () => {
    const { total } = buildReport(
      makeInput(1, (strategy) => ({ right: strategy === S ? 3 : 0 })),
    );

    expect(total.sharedQuestions).toBe(0);
    expect(total[S].index).toBeNull();
  });

  it('EVAL-19 declares a winner that is right in significantly more questions', () => {
    const report = buildReport(
      makeInput(20, (strategy, index) => ({
        right: strategy === F && index < 6 ? 1 : 3,
      })),
    );

    expect(report.onlyRight).toEqual({
      [S]: ['Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06'],
      [F]: [],
    });
    expect(report.pValue).toBeCloseTo(0.03125);
    expect(report.winner).toBe(S);
  });

  it('EVAL-19 has no winner when chance explains the difference', () => {
    const report = buildReport(
      makeInput(20, (strategy, index) => ({
        right: strategy === F && index < 5 ? 1 : 3,
      })),
    );

    expect(report.pValue).toBeCloseTo(0.0625);
    expect(report.winner).toBeNull();
    expect(report.noWinnerReasons.join()).toContain('acaso');
  });

  it('EVAL-19 has no winner when it has severe errors in more questions', () => {
    const report = buildReport(
      makeInput(20, (strategy, index) => ({
        right: strategy === F && index < 10 ? 0 : 3,
        severe: strategy === S && index === 19,
      })),
    );

    expect(report.total[S].index!).toBeGreaterThan(report.total[F].index!);
    expect(report.total[S].severeQuestions).toBe(1);
    expect(report.winner).toBeNull();
    expect(report.noWinnerReasons.join()).toContain('erro grave');
  });

  it.each([
    [0, 0, 1],
    [6, 0, 0.03125],
    [1, 9, 0.021484375],
    [5, 5, 1],
  ])('EVAL-19 computes the exact McNemar test for %i and %i', (a, b, p) => {
    expect(mcNemar(a, b)).toBeCloseTo(p, 10);
  });

  it('EVAL-16 shows how often the user agrees with the judge', () => {
    const input = makeInput(20, (strategy, index) => ({
      right: strategy === F && index < 6 ? 0 : 3,
    }));

    const reliable = buildReport({
      ...input,
      sample: disagree(input.sample, 2),
    });
    expect(reliable.agreement).toEqual({ agreed: 18, total: 20 });
    expect(reliable.winner).toBe(S);

    const unreliable = buildReport({
      ...input,
      sample: disagree(input.sample, 3),
    });
    expect(unreliable.agreement).toEqual({ agreed: 17, total: 20 });
    expect(unreliable.winner).toBeNull();
    expect(renderReport(unreliable)).toMatch(
      /^# .*\n\n> \*\*Notas não confiáveis:\*\* .*17 de 20/,
    );
  });

  it('EVAL-16 counts a different severe error as a disagreement', () => {
    const input = makeInput(20);
    input.sample![0].severeError = true;

    expect(buildReport(input).agreement!.agreed).toBe(19);
  });

  it('EVAL-16 refuses the full report without the 20 texts of the user', () => {
    const input = makeInput(20);

    expect(() => buildReport({ ...input, sample: null })).toThrow('amostra');
    expect(() =>
      buildReport({ ...input, sample: input.sample!.slice(1) }),
    ).toThrow('amostra');
  });

  it('EVAL-13 needs the judge and the code to agree that a text is right', () => {
    const input = makeInput(1);
    input.executions[0].text = 'Houve 14 defesas em 2024.';
    const report = buildReport(input);

    expect(report.total[S].rates.correct).toBeCloseTo(2 / 3);
    expect(report.divergences).toEqual([
      expect.objectContaining({
        questionId: 'Q01',
        judge: true,
        numeric: false,
        text: 'Houve 14 defesas em 2024.',
      }),
    ]);
  });

  it('EVAL-23 counts as right the refusal the model wrote and the judge accepted', () => {
    const input = makeInput(13);
    input.executions
      .filter(({ questionId }) => questionId === 'Q13')
      .forEach((execution) => {
        execution.text = 'Não é possível concluir com esses dados.';
      });

    expect(buildReport(input).total[S].correctQuestions).toBe(13);
  });

  it('EVAL-15 refuses a text that has no judgment', () => {
    const input = makeInput(1);
    input.judgments.pop();

    expect(() => buildReport(input)).toThrow('Q01');
  });

  it('EVAL-20 separates categories and the questions that tuned the prompt', () => {
    const report = buildReport(
      makeInput(36, (strategy, index) =>
        // Q29 a Q34 aceitam recusa ou não têm dados.
        index >= 28 && index < 34
          ? { change: { status: 'inconclusive', text: 'Sem dados.' } }
          : { right: strategy === S || index !== 35 ? 3 : 0 },
      ),
    );

    expect(report.groups.map(({ name, questions }) => [name, questions])).toEqual(
      expect.arrayContaining([
        ['reference', 34],
        ['others', 2],
        ['noData', 5],
        ['multiple', 3],
      ]),
    );
    const others = report.groups.find(({ name }) => name === 'others')!;
    expect(others[S].correctQuestions).toBe(2);
    expect(others[F].correctQuestions).toBe(1);
    expect(renderReport(report)).toContain(
      '| Outras perguntas | function_calling | 1 de 2 |',
    );
  });

  it('EVAL-20 shows every measure of the two strategies side by side', () => {
    const input = makeInput(20, (strategy, index) => ({
      right: strategy === F && index < 6 ? 1 : 3,
      change: { latencyMs: strategy === S ? 7_000 : 9_500 },
    }));
    input.executions
      .filter(({ strategy }) => strategy === F)
      .slice(0, 2)
      .forEach((execution, index) => {
        execution.text = null;
        execution.failure = index === 0 ? 'timeout' : 'rejected';
      });
    const text = renderReport(buildReport(input));
    const row = (label: string) =>
      text
        .split('\n')
        .find((line) => line.startsWith(`| ${label} |`))
        ?.split('|')
        .slice(2, 4)
        .map((cell) => cell.trim());

    expect(text).toContain('**Vencedora: structured_output**');
    expect(row('Perguntas certas')).toEqual(['20 de 20', '14 de 20']);
    expect(row('Plano certo')).toEqual(['100,0%', '100,0%']);
    expect(row('Latência P50')).toEqual(['7,0 s', '9,5 s']);
    expect(row('Latência P95')).toEqual(['7,0 s', '9,5 s']);
    expect(row('Tokens por pergunta')).toEqual(['1600', '1600']);
    expect(row('Chamadas ao modelo')).toEqual(['2,0', '2,0']);
    expect(row('Timeouts')).toEqual(['0', '1']);
    expect(row('Falhas')).toEqual(['0', '2']);
    expect(row('Índice')![0]).toBe('100,0');
    expect(text).toContain('nas 14 perguntas que as duas acertaram');
    [
      'Só structured_output acertou: Q01, Q02, Q03, Q04, Q05, Q06',
      'Perguntas de referência',
    ].forEach((part) => expect(text).toContain(part));
  });

  it('EVAL-21 never declares a winner in a rehearsal', () => {
    const input = makeInput(20, (strategy) => ({
      right: strategy === S ? 3 : 0,
    }));
    const report = buildReport({ ...input, sample: null, isRehearsal: true });

    expect(report.winner).toBeNull();
    expect(renderReport(report)).toContain('Ensaio');
  });

  it('EVAL-20 computes percentiles by nearest rank', () => {
    const values = Array.from({ length: 20 }, (_, index) => 20 - index);

    expect(percentile(values, 50)).toBe(10);
    expect(percentile(values, 95)).toBe(19);
    expect(percentile([7], 95)).toBe(7);
  });
});
