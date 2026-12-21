import { makeTeacherTechnicalScientificProductionsData } from 'test/factories/make-teacher-technical-scientific-productions-data';

function makeEntity() {
  return makeTeacherTechnicalScientificProductionsData();
}

describe('TeacherTechnicalScientificProductionsData entity', () => {
  it('COV-17 should store 0 in periodicals', () => {
    const entity = makeEntity();

    entity.periodicals = 5;
    expect(entity.periodicals).toBe(5);

    entity.periodicals = 0;
    expect(entity.periodicals).toBe(0);
  });

  it('COV-17 should store 0 in congress', () => {
    const entity = makeEntity();

    entity.congress = 5;
    expect(entity.congress).toBe(5);

    entity.congress = 0;
    expect(entity.congress).toBe(0);
  });

  it('COV-17 should store 0 in booksChapter', () => {
    const entity = makeEntity();

    entity.booksChapter = 5;
    expect(entity.booksChapter).toBe(5);

    entity.booksChapter = 0;
    expect(entity.booksChapter).toBe(0);
  });

  it('COV-17 should store 0 in programs', () => {
    const entity = makeEntity();

    entity.programs = 5;
    expect(entity.programs).toBe(5);

    entity.programs = 0;
    expect(entity.programs).toBe(0);
  });

  it('COV-17 should store 0 in abstracts', () => {
    const entity = makeEntity();

    entity.abstracts = 5;
    expect(entity.abstracts).toBe(5);

    entity.abstracts = 0;
    expect(entity.abstracts).toBe(0);
  });

  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });
});
