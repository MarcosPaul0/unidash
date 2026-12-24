import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AssistantToolCatalog } from '@/domain/application/assistant-tools/assistant-tool-catalog';
import { AnswerCourseQuestionUseCase } from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { CourseAssistantModule } from '@/infra/course-assistant/course-assistant.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { type Approval, assertApproved, parseDataset } from './dataset';
import {
  appendExecution,
  assertOutsideGit,
  readExecutions,
  takeLock,
} from './evaluation-files';
import {
  assertSame,
  type Baseline,
  fingerprintOf,
  hashEvaluatedCode,
  hashOf,
  type Manifest,
} from './manifest';
import { OllamaControl } from './ollama-control';
import { OllamaRecorder } from './ollama-recorder';
import { assertReadOnly, readOnlyUrl } from './read-only-url';
import { makeAsk, runEvaluation } from './run-evaluation';

/**
 * Faz as perguntas às duas estratégias, com o banco e o modelo do .env.
 * Interrompida, continua de onde parou com o mesmo EVALUATION_ID.
 *
 *   pnpm evaluate:strategies run.step
 *   QUESTIONS=Q01,Q27 ROUNDS=1 pnpm evaluate:strategies run.step   (ensaio)
 */
const RUNS = path.resolve(
  __dirname,
  '../../../../../.specs/features/assistant-strategy-evaluation/runs',
);
const ROUNDS = 3;

function readApproval() {
  const file = path.join(__dirname, 'approval.json');

  return existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as Approval)
    : null;
}

test('asks both strategies', { timeout: 43_200_000 }, async () => {
  const folder = path.join(
    RUNS,
    process.env.EVALUATION_ID ?? new Date().toISOString().slice(0, 10),
  );
  const executionsFile = path.join(folder, 'executions.jsonl');
  const manifestFile = path.join(folder, 'manifest.json');
  const finishedFile = path.join(folder, 'finished.json');
  assertOutsideGit(folder);

  if (existsSync(finishedFile)) {
    throw new Error(`Esta avaliação já terminou: ${folder}`);
  }

  const codeHash = hashEvaluatedCode();

  const model = process.env.LLM_MODEL!;
  const ollama = process.env.LLM_BASE_URL!;
  const control = new OllamaControl(ollama, model);
  const recorder = new OllamaRecorder();
  process.env.DB_URL = readOnlyUrl(process.env.DB_URL!);
  process.env.LLM_BASE_URL = await recorder.start(ollama);

  mkdirSync(folder, { recursive: true });
  const releaseLock = takeLock(RUNS);
  const app = await NestFactory.createApplicationContext(
    CourseAssistantModule,
    { logger: ['error'] },
  );

  try {
    const prisma = app.get(PrismaService, { strict: false });
    await assertReadOnly(prisma);

    const courses = await prisma.course.findMany({ select: { id: true } });
    const courseId = process.env.EVALUATION_COURSE_ID ?? courses[0].id;

    if (courses.length !== 1 && !process.env.EVALUATION_COURSE_ID) {
      throw new Error('Informe EVALUATION_COURSE_ID: há mais de um curso.');
    }

    const catalog = app.get(AssistantToolCatalog, { strict: false });
    const dataset = readFileSync(path.join(__dirname, 'dataset.json'), 'utf8');
    const datasetHash = hashOf(dataset);
    const chosen = process.env.QUESTIONS?.split(',');
    const rounds = Number(process.env.ROUNDS ?? ROUNDS);
    const questions = parseDataset(JSON.parse(dataset), catalog).filter(
      ({ id }) => !chosen || chosen.includes(id),
    );

    // Um ensaio não decide nada: pode vir antes da aprovação.
    if (!chosen && rounds === ROUNDS) {
      assertApproved(readApproval(), datasetHash);
    }

    const currentYear = new Date().getFullYear();
    const readFingerprint = () => fingerprintOf(catalog, courseId, currentYear);
    const current: Manifest = {
      datasetHash,
      codeHash,
      model,
      ...(await control.describe()),
      timeLimitSeconds: Number(process.env.LLM_TIMEOUT_SECONDS),
      currentYear,
      courseId,
      questions: questions.map(({ id }) => id),
      rounds,
    };

    if (!existsSync(manifestFile)) {
      const baseline: Baseline = {
        sizeVram: await control.reset(),
        fingerprint: await readFingerprint(),
      };
      writeFileSync(
        manifestFile,
        JSON.stringify({ ...current, ...baseline }, null, 2),
      );
    }

    const manifest = JSON.parse(
      readFileSync(manifestFile, 'utf8'),
    ) as Manifest & Baseline;
    assertSame(manifest, current);

    const result = await runEvaluation({
      questions,
      rounds: manifest.rounds,
      done: readExecutions(executionsFile),
      sizeVram: manifest.sizeVram,
      fingerprint: manifest.fingerprint,
      readFingerprint,
      control,
      recorder,
      ask: makeAsk({
        assistant: app.get(AnswerCourseQuestionUseCase, { strict: false }),
        catalog,
        courseId,
      }),
      save: (execution) => appendExecution(executionsFile, execution),
    });
    writeFileSync(finishedFile, JSON.stringify(result));

    if (!result.valid) {
      throw new Error('Avaliação inválida: os dados do curso mudaram.');
    }
  } finally {
    await app.close();
    await recorder.stop();
    releaseLock();
  }
});
