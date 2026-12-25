import { execSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import { LanguageModel } from '@/domain/application/language-model/language-model';
import { AnswerCourseQuestionUseCase } from '@/domain/application/use-cases/answer-course-question/answer-course-question';
import { CourseAssistantModule } from '@/infra/course-assistant/course-assistant.module';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { EnvService } from '@/infra/env/env.service';
import { hashEvaluatedCode } from './evaluated-code';
import referenceQuestions from './questions.json';

/**
 * Faz as perguntas de referência ao código real, com o banco e o modelo do
 * .env, e só lê o banco. As respostas têm dados do curso, por isso ficam fora
 * do git; quem lê registra em result.json se cada uma está certa.
 *
 *   pnpm evaluate:assistant
 *   QUESTIONS=5,13 pnpm evaluate:assistant   (só algumas, a partir de 1)
 *   QUESTIONS_FILE=outras.json pnpm evaluate:assistant   (perguntas de controle)
 */
const OUTPUT = path.resolve(
  __dirname,
  '../../../../../.specs/features/assistant-tools/evaluation',
);

test('asks the reference questions', { timeout: 3_600_000 }, async () => {
  const app = await NestFactory.createApplicationContext(CourseAssistantModule, {
    logger: ['error'],
  });
  const assistant = app.get(AnswerCourseQuestionUseCase, { strict: false });
  const model = app.get(EnvService, { strict: false }).get('LLM_MODEL');
  // O que o modelo devolveu em cada chamada mostra por que um texto saiu.
  const languageModel = app.get(LanguageModel, { strict: false });
  const outputs: unknown[] = [];
  (['generate', 'write'] as const).forEach((method) => {
    const call = languageModel[method].bind(languageModel) as (
      request: unknown,
    ) => Promise<unknown>;

    languageModel[method] = async (request: unknown) => {
      const output = await call(request);
      outputs.push(process.env.WITH_REQUESTS ? { request, output } : output);

      return output as string;
    };
  });
  const courses = await app
    .get(PrismaService, { strict: false })
    .course.findMany({ select: { id: true } });
  const courseId = process.env.EVALUATION_COURSE_ID ?? courses[0].id;

  if (courses.length !== 1 && !process.env.EVALUATION_COURSE_ID) {
    throw new Error('Informe EVALUATION_COURSE_ID: há mais de um curso.');
  }

  const questions = process.env.QUESTIONS_FILE
    ? (JSON.parse(
        readFileSync(process.env.QUESTIONS_FILE, 'utf8'),
      ) as typeof referenceQuestions)
    : referenceQuestions;
  const chosen = process.env.QUESTIONS?.split(',').map(Number);
  const file = path.join(OUTPUT, process.env.OUTPUT_NAME ?? 'answers.jsonl');
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(
    file,
    `${JSON.stringify({
      model,
      commit: execSync('git rev-parse HEAD').toString().trim(),
      hash: hashEvaluatedCode(),
    })}\n`,
  );

  for (const [index, { question, expected }] of questions.entries()) {
    if (chosen && !chosen.includes(index + 1)) {
      continue;
    }

    outputs.length = 0;
    const start = Date.now();
    const { value } = await assistant.execute({ courseId, question });
    const seconds = Math.round((Date.now() - start) / 100) / 10;

    appendFileSync(
      file,
      `${JSON.stringify({
        number: index + 1,
        question,
        expected,
        seconds,
        ...(value instanceof Error
          ? { error: value.message }
          : {
              status: value.answer.status,
              text: value.answer.text,
              writingFailure: value.writingFailure,
              consulted: value.answer.consultedData.map(
                ({ label, period }) => `${label} ${period}`,
              ),
            }),
        outputs,
      })}\n`,
    );
  }

  await app.close();
});
