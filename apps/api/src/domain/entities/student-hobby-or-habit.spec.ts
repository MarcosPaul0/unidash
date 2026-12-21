import { StudentHobbyOrHabit } from './student-hobby-or-habit';

function makeEntity() {
  return StudentHobbyOrHabit.create({ hobbyOrHabit: 'videoGames', description: 'Jogos' });
}

describe('StudentHobbyOrHabit entity', () => {
  it('COV-11 should expose the value set in hobbyOrHabit', () => {
    const entity = makeEntity();
    const valueA = 'videoGames';
    const valueB = 'physicalActivity';

    entity.hobbyOrHabit = valueA;
    expect(entity.hobbyOrHabit).toEqual(valueA);

    entity.hobbyOrHabit = valueB;
    expect(entity.hobbyOrHabit).toEqual(valueB);
    entity.hobbyOrHabit = undefined as unknown as typeof valueB;
    expect(entity.hobbyOrHabit).toEqual(valueB);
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
