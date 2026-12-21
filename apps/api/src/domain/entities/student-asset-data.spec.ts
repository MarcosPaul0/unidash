import { StudentAssetData } from './student-asset-data';

function makeEntity() {
  return StudentAssetData.create({ studentIncomingDataId: 'incoming-1', asset: 'car', description: 'Carro' });
}

describe('StudentAssetData entity', () => {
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

  it('COV-11 should expose the value set in asset', () => {
    const entity = makeEntity();
    const valueA = 'car';
    const valueB = 'motorcycle';

    entity.asset = valueA;
    expect(entity.asset).toEqual(valueA);

    entity.asset = valueB;
    expect(entity.asset).toEqual(valueB);
    entity.asset = undefined as unknown as typeof valueB;
    expect(entity.asset).toEqual(valueB);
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
