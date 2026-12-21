import { StudentHobbyOrHabitData } from './student-hobby-or-habit-data';

function makeEntity() {
  return StudentHobbyOrHabitData.create({ studentIncomingDataId: 'incoming-1', hobbyOrHabit: 'videoGames', description: 'Jogos' });
}

describe('StudentHobbyOrHabitData entity', () => {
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
