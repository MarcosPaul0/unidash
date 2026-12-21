import { StudentAffinityByDisciplineData } from './student-affinity-by-discipline-data';

function makeEntity() {
  return StudentAffinityByDisciplineData.create({ studentIncomingDataId: 'incoming-1', discipline: 'history', affinityLevel: 'low' });
}

describe('StudentAffinityByDisciplineData entity', () => {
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

  it('COV-11 should expose the value set in discipline', () => {
    const entity = makeEntity();
    const valueA = 'history';
    const valueB = 'geography';

    entity.discipline = valueA;
    expect(entity.discipline).toEqual(valueA);

    entity.discipline = valueB;
    expect(entity.discipline).toEqual(valueB);
    entity.discipline = undefined as unknown as typeof valueB;
    expect(entity.discipline).toEqual(valueB);
  });

  it('COV-11 should expose the value set in affinityLevel', () => {
    const entity = makeEntity();
    const valueA = 'low';
    const valueB = 'medium';

    entity.affinityLevel = valueA;
    expect(entity.affinityLevel).toEqual(valueA);

    entity.affinityLevel = valueB;
    expect(entity.affinityLevel).toEqual(valueB);
    entity.affinityLevel = undefined as unknown as typeof valueB;
    expect(entity.affinityLevel).toEqual(valueB);
  });
});
