import { StudentTechnologyData } from './student-technology-data';

function makeEntity() {
  return StudentTechnologyData.create({ studentIncomingDataId: 'incoming-1', technology: 'internetNavigation', description: 'Internet' });
}

describe('StudentTechnologyData entity', () => {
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

  it('COV-11 should expose the value set in technology', () => {
    const entity = makeEntity();
    const valueA = 'internetNavigation';
    const valueB = 'softwareInstallation';

    entity.technology = valueA;
    expect(entity.technology).toEqual(valueA);

    entity.technology = valueB;
    expect(entity.technology).toEqual(valueB);
    entity.technology = undefined as unknown as typeof valueB;
    expect(entity.technology).toEqual(valueB);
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
