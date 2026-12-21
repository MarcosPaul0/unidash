import { makeCity } from 'test/factories/make-city';

function makeEntity() {
  return makeCity();
}

describe('City entity', () => {
  it('COV-11 should expose the value set in name', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.name = valueA;
    expect(entity.name).toEqual(valueA);

    entity.name = valueB;
    expect(entity.name).toEqual(valueB);
    entity.name = undefined as unknown as typeof valueB;
    expect(entity.name).toEqual(valueB);
  });

  it('COV-11 should expose the value set in stateId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.stateId = valueA;
    expect(entity.stateId).toEqual(valueA);

    entity.stateId = valueB;
    expect(entity.stateId).toEqual(valueB);
    entity.stateId = undefined as unknown as typeof valueB;
    expect(entity.stateId).toEqual(valueB);
  });
});
