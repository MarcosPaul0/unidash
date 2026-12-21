import { StudentUniversityChoiceReason } from './student-university-choice-reason';

function makeEntity() {
  return StudentUniversityChoiceReason.create({ choiceReason: 'reputation', description: 'Reputação' });
}

describe('StudentUniversityChoiceReason entity', () => {
  it('COV-11 should expose the value set in universityReason', () => {
    const entity = makeEntity();
    const valueA = 'reputation';
    const valueB = 'closePeople';

    entity.universityReason = valueA;
    expect(entity.universityReason).toEqual(valueA);

    entity.universityReason = valueB;
    expect(entity.universityReason).toEqual(valueB);
    entity.universityReason = undefined as unknown as typeof valueB;
    expect(entity.universityReason).toEqual(valueB);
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
