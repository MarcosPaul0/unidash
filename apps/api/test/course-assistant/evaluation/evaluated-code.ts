import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const API = path.resolve(__dirname, '../../..');
const TOOLS = 'src/domain/application/assistant-tools';

/** Muda quando muda algo que altera as respostas: a avaliação vale só para ele. */
export function hashEvaluatedCode() {
  const tools = readdirSync(path.join(API, TOOLS), { recursive: true })
    .map((file) => path.join(TOOLS, String(file)))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'))
    .sort();
  const hash = createHash('sha256');

  [
    ...tools,
    'src/domain/application/use-cases/answer-course-question/answer-course-question.ts',
    'src/infra/language-model/ollama-language-model.ts',
    'test/course-assistant/evaluation/questions.json',
  ].forEach((file) =>
    hash.update(file).update(readFileSync(path.join(API, file))),
  );

  return hash.digest('hex');
}
