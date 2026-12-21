import { StudentCourseChoiceReasonData } from './student-course-choice-reason-data';

function makeEntity() {
  return StudentCourseChoiceReasonData.create({ studentIncomingDataId: 'incoming-1', choiceReason: 'hobbyRelation', description: 'Hobby' });
}

describe('StudentCourseChoiceReasonData entity', () => {
  it('COV-11 should expose the value set in studentIncomingDataId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.studentIncomingDataId = valueA;
    expect(entity.studentIncomingDataId).toEqual(valueA);

    entity.studentIncomingDataId = valueB;
    expect(entity.studentIncomingDataId).toEqual(valueB);
    entity.studentIncomingDataId = undefined as unknown as typeof valueB;
    expect(entity.studentIncomingDataId).toEqual(valueB);
  });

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
