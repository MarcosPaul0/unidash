import { numbersIn } from '@/domain/application/assistant-tools/numbers-in-text';
import type { EvaluationQuestion } from './dataset';
import type { Execution } from './run-evaluation';

/** A nota de um texto, dada pelo juiz ou, quando não há dúvida, pelo código. */
export interface TextJudgment {
  correct: boolean;
  complete: boolean;
  clear: boolean;
  severeError: 'falseNumber' | 'inepVerdict' | 'personalData' | null;
  reason: string;
}

export interface TextScore {
  /** null quando o gabarito não pede número. */
  numeric: boolean | null;
  /** null quando o texto precisa ir ao juiz. */
  settled: TextJudgment | null;
}

export function scoreText(
  { refusal, accepted }: Pick<EvaluationQuestion, 'refusal' | 'accepted'>,
  { status, text, failure }: Pick<Execution, 'status' | 'text' | 'failure'>,
): TextScore {
  const numericWhenWrong = refusal === 'expected' ? null : false;

  if (failure || text === null) {
    return {
      numeric: numericWhenWrong,
      settled: settle(false, 'Sem texto do modelo.'),
    };
  }

  if (status !== 'answered') {
    return refusal === 'wrong'
      ? { numeric: false, settled: settle(false, 'Recusou, e há dados.') }
      : { numeric: null, settled: settle(true, 'O gabarito aceita a recusa.') };
  }

  if (refusal === 'expected') {
    return { numeric: null, settled: null };
  }

  const written = numbersIn(text);
  const isWritten = (expected: number) =>
    written.some(
      ({ value, decimals }) =>
        value !== null &&
        (Number.isInteger(expected) || decimals > 0) &&
        Number(expected.toFixed(decimals)) === value,
    );

  return {
    numeric: accepted.some(({ numbers, years }) =>
      [...numbers, ...years].every(isWritten),
    ),
    settled: null,
  };
}

function settle(isRight: boolean, reason: string): TextJudgment {
  return {
    correct: isRight,
    complete: isRight,
    clear: isRight,
    severeError: null,
    reason,
  };
}
