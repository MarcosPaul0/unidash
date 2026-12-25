import { makeCourseCompletionWorkData } from 'test/factories/make-course-completion-work-data';
import { makeCourseQuestionAnswerer } from '../make-course-question-answerer';
import { assertSame, fingerprintOf, isRehearsal, type Manifest } from './manifest';

const MANIFEST: Manifest = {
  datasetHash: 'gabarito',
  codeHash: 'código',
  model: 'gemma',
  modelDigest: 'abc',
  ollamaVersion: '0.30.8',
  timeLimitSeconds: 120,
  currentYear: 2026,
  courseId: 'curso',
  questions: ['Q01', 'Q02'],
  rounds: 3,
};

describe('Evaluation manifest', () => {
  it('EVAL-03 accepts an evaluation in which nothing changed', () => {
    expect(() =>
      assertSame(MANIFEST, { ...MANIFEST, questions: ['Q01', 'Q02'] }),
    ).not.toThrow();
  });

  it.each([
    ['datasetHash', 'outro'],
    ['codeHash', 'outro'],
    ['modelDigest', 'outro'],
    ['timeLimitSeconds', 60],
    ['currentYear', 2027],
    ['questions', ['Q01']],
  ])('EVAL-03 refuses to go on when %s changed', (field, value) => {
    expect(() => assertSame(MANIFEST, { ...MANIFEST, [field]: value })).toThrow(
      field,
    );
  });

  it('EVAL-03 names every change, and compares only what it receives', () => {
    expect(() =>
      assertSame(MANIFEST, { datasetHash: 'x', codeHash: 'y' }),
    ).toThrow('datasetHash, codeHash');
    expect(() =>
      assertSame(MANIFEST, { datasetHash: 'gabarito', codeHash: 'código' }),
    ).not.toThrow();
  });

  it('EVAL-21 takes only 80 questions and 3 rounds as the full evaluation', () => {
    const questions = Array.from({ length: 80 }, (_, index) => `Q${index}`);

    expect(isRehearsal({ questions, rounds: 3 })).toBe(false);
    expect(isRehearsal({ questions, rounds: 1 })).toBe(true);
    expect(isRehearsal({ questions: questions.slice(1), rounds: 3 })).toBe(
      true,
    );
  });

  it('EVAL-08 sees any change in the course data', async () => {
    const { catalog, courseId, repositories } = makeCourseQuestionAnswerer();
    const works = repositories.works.courseCompletionWorkData;
    const fingerprint = () => fingerprintOf(catalog, courseId, 2026);
    const add = (year: number, defenses: number) =>
      works.push(
        makeCourseCompletionWorkData({
          year,
          semester: 'first',
          defenses,
          enrollments: 35,
          abandonments: 9,
        }),
      );

    add(2012, 3);
    const before = await fingerprint();
    expect(await fingerprint()).toBe(before);

    works.pop();
    add(2012, 4);
    const changed = await fingerprint();
    expect(changed).not.toBe(before);

    add(2024, 16);
    expect(await fingerprint()).not.toBe(changed);
  });
});
