import { StudentCourseChoiceReason } from './student-course-choice-reason';

function makeEntity() {
  return StudentCourseChoiceReason.create({ choiceReason: 'hobbyRelation', description: 'Hobby' });
}

describe('StudentCourseChoiceReason entity', () => {
  it('COV-11 should expose the value set in choiceReason', () => {
    const entity = makeEntity();
    const valueA = 'hobbyRelation';
    const valueB = 'financialReasons';

    entity.choiceReason = valueA;
    expect(entity.choiceReason).toEqual(valueA);

    entity.choiceReason = valueB;
    expect(entity.choiceReason).toEqual(valueB);
    entity.choiceReason = undefined as unknown as typeof valueB;
    expect(entity.choiceReason).toEqual(valueB);
  });

  it('COV-11 should expose the value set in description', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.description = valueA;
    expect(entity.description).toEqual(valueA);

    entity.description = valueB;
    expect(entity.description).toEqual(valueB);
    entity.description = undefined as unknown as typeof valueB;
    expect(entity.description).toEqual(valueB);
  });
});
