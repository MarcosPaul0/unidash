import { StudentAsset } from './student-asset';

function makeEntity() {
  return StudentAsset.create({ asset: 'car', description: 'Carro' });
}

describe('StudentAsset entity', () => {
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
