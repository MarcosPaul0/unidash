import { makeCourse } from 'test/factories/make-course';

function makeEntity() {
  return makeCourse();
}

describe('Course entity', () => {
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
});
