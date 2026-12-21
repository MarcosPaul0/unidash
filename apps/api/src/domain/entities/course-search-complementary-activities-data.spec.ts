import { makeCourseSearchComplementaryActivitiesData } from 'test/factories/make-course-search-complementary-activities-data';

function makeEntity() {
  return makeCourseSearchComplementaryActivitiesData();
}

describe('CourseSearchComplementaryActivitiesData entity', () => {
  it('COV-17 should store 0 in year', () => {
    const entity = makeEntity();

    entity.year = 5;
    expect(entity.year).toBe(5);

    entity.year = 0;
    expect(entity.year).toBe(0);
  });

  it('COV-17 should store 0 in scientificInitiation', () => {
    const entity = makeEntity();

    entity.scientificInitiation = 5;
    expect(entity.scientificInitiation).toBe(5);

    entity.scientificInitiation = 0;
    expect(entity.scientificInitiation).toBe(0);
  });

  it('COV-17 should store 0 in developmentInitiation', () => {
    const entity = makeEntity();

    entity.developmentInitiation = 5;
    expect(entity.developmentInitiation).toBe(5);

    entity.developmentInitiation = 0;
    expect(entity.developmentInitiation).toBe(0);
  });

  it('COV-17 should store 0 in publishedArticles', () => {
    const entity = makeEntity();

    entity.publishedArticles = 5;
    expect(entity.publishedArticles).toBe(5);

    entity.publishedArticles = 0;
    expect(entity.publishedArticles).toBe(0);
  });

  it('COV-17 should store 0 in fullPublishedArticles', () => {
    const entity = makeEntity();

    entity.fullPublishedArticles = 5;
    expect(entity.fullPublishedArticles).toBe(5);

    entity.fullPublishedArticles = 0;
    expect(entity.fullPublishedArticles).toBe(0);
  });

  it('COV-17 should store 0 in publishedAbstracts', () => {
    const entity = makeEntity();

    entity.publishedAbstracts = 5;
    expect(entity.publishedAbstracts).toBe(5);

    entity.publishedAbstracts = 0;
    expect(entity.publishedAbstracts).toBe(0);
  });

  it('COV-17 should store 0 in presentationOfWork', () => {
    const entity = makeEntity();

    entity.presentationOfWork = 5;
    expect(entity.presentationOfWork).toBe(5);

    entity.presentationOfWork = 0;
    expect(entity.presentationOfWork).toBe(0);
  });

  it('COV-17 should store 0 in participationInEvents', () => {
    const entity = makeEntity();

    entity.participationInEvents = 5;
    expect(entity.participationInEvents).toBe(5);

    entity.participationInEvents = 0;
    expect(entity.participationInEvents).toBe(0);
  });

  it('COV-11 should expose the value set in courseId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.courseId = valueA;
    expect(entity.courseId).toEqual(valueA);

    entity.courseId = valueB;
    expect(entity.courseId).toEqual(valueB);
    entity.courseId = undefined as unknown as typeof valueB;
    expect(entity.courseId).toEqual(valueB);
  });

  it('COV-11 should expose the value set in semester', () => {
    const entity = makeEntity();
    const valueA = 'first';
    const valueB = 'second';

    entity.semester = valueA;
    expect(entity.semester).toEqual(valueA);

    entity.semester = valueB;
    expect(entity.semester).toEqual(valueB);
    entity.semester = undefined as unknown as typeof valueB;
    expect(entity.semester).toEqual(valueB);
  });
});
