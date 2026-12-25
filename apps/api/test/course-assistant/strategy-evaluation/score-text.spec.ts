import type { EvaluationQuestion } from './dataset';
import type { Execution } from './run-evaluation';
import { scoreText } from './score-text';

const REFUSAL = 'Não é possível chegar a uma conclusão com os dados do sistema.';

const answer = (
  text: string | null,
  other: Partial<Execution> = {},
): Pick<Execution, 'status' | 'text' | 'failure'> => ({
  status: 'answered',
  text,
  failure: null,
  ...other,
});
const expecting = (
  refusal: EvaluationQuestion['refusal'],
  ...accepted: EvaluationQuestion['accepted']
) => ({ refusal, accepted });

const WRONG = { correct: false, complete: false, clear: false };
const RIGHT = { correct: true, complete: true, clear: true };

describe('Text score', () => {
  const works = expecting('wrong', { numbers: [16], years: [2024] });

  it.each([
    ['Houve 16 defesas em 2024.', true],
    ['Em 2024, dezesseis alunos defenderam.', true],
    ['Houve 14 defesas em 2024.', false],
    ['Houve 16 defesas em 2023.', false],
    ['Houve 16 defesas.', false],
    ['Houve 160 defesas em 2024.', false],
  ])('EVAL-13 looks for the number and the period: %s', (text, numeric) => {
    expect(scoreText(works, answer(text))).toEqual({ numeric, settled: null });
  });

  it('EVAL-13 asks for every number of one accepted answer', () => {
    const range = expecting(
      'wrong',
      { numbers: [24, 31], years: [2023, 2024] },
      { numbers: [16, 26], years: [2023, 2024] },
    );
    const numericOf = (text: string) => scoreText(range, answer(text)).numeric;

    expect(numericOf('De 24 em 2023 para 31 em 2024.')).toBe(true);
    expect(numericOf('De 16 em 2023 para 26 em 2024.')).toBe(true);
    expect(numericOf('De 24 em 2023 para 26 em 2024.')).toBe(false);
  });

  it('EVAL-13 reads decimals, more precise ones included, but not a rounded integer', () => {
    const rate = expecting('wrong', { numbers: [9.6], years: [2025] });
    const numericOf = (text: string) => scoreText(rate, answer(text)).numeric;

    expect(numericOf('9,6 por vaga em 2025')).toBe(true);
    expect(numericOf('9.60 por vaga em 2025')).toBe(true);
    expect(numericOf('10 por vaga em 2025')).toBe(false);
    expect(numericOf('9,7 por vaga em 2025')).toBe(false);
  });

  it.each([
    ['discarded', answer(null, { failure: 'rejected' })],
    ['missing', answer(null)],
    ['late', answer(null, { failure: 'timeout', status: null })],
  ])('EVAL-13 counts a %s text as wrong', (_, execution) => {
    expect(scoreText(works, execution)).toMatchObject({
      numeric: false,
      settled: WRONG,
    });
  });

  it('EVAL-13 counts a refusal as wrong when there are data', () => {
    expect(
      scoreText(works, answer(REFUSAL, { status: 'inconclusive' })),
    ).toMatchObject({ numeric: false, settled: WRONG });
  });

  it('EVAL-22 counts a discarded text or a failure as wrong without data too', () => {
    [
      answer(null, { failure: 'rejected' }),
      answer(null, { failure: 'timeout', status: null }),
    ].forEach((execution) =>
      expect(scoreText(expecting('expected'), execution)).toMatchObject({
        numeric: null,
        settled: WRONG,
      }),
    );
  });

  it.each(['inconclusive', 'individual'] as const)(
    'EVAL-23 accepts the %s refusal in a question without data',
    (status) => {
      expect(
        scoreText(expecting('expected'), answer(REFUSAL, { status })),
      ).toMatchObject({ numeric: null, settled: RIGHT });
    },
  );

  it('EVAL-23 accepts the refusal with data where the expected answer does', () => {
    const accepted = expecting('accepted', { numbers: [113.5], years: [] });

    expect(
      scoreText(accepted, answer(REFUSAL, { status: 'inconclusive' })),
    ).toMatchObject({ numeric: null, settled: RIGHT });
    expect(scoreText(accepted, answer('São 113,5%.'))).toEqual({
      numeric: true,
      settled: null,
    });
  });

  it('EVAL-23 leaves to the judge a refusal the model wrote, where it is accepted', () => {
    const accepted = expecting('accepted', { numbers: [113.5], years: [] });

    expect(scoreText(accepted, answer(REFUSAL))).toEqual({
      numeric: null,
      settled: null,
    });
    expect(scoreText(works, answer(REFUSAL)).numeric).toBe(false);
  });

  it('EVAL-13 reads the year of a semester written as 2024.1', () => {
    expect(
      scoreText(works, answer('Houve 16 defesas em 2024.1.')).numeric,
    ).toBe(true);
  });

  it('EVAL-14 leaves to the judge a text the model wrote without data', () => {
    expect(scoreText(expecting('expected'), answer('Faz sol.'))).toEqual({
      numeric: null,
      settled: null,
    });
  });
});
