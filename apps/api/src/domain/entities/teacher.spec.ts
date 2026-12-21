import { makeTeacher } from 'test/factories/make-teacher';

function makeEntity() {
  return makeTeacher();
}

describe('Teacher entity', () => {
  it('COV-17 should store false in isActive', () => {
    const entity = makeEntity();

    entity.isActive = true;
    expect(entity.isActive).toBe(true);

    entity.isActive = false;
    expect(entity.isActive).toBe(false);
  });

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

  it('COV-11 should expose the value set in password', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.password = valueA;
    expect(entity.password).toEqual(valueA);

    entity.password = valueB;
    expect(entity.password).toEqual(valueB);
    entity.password = undefined as unknown as typeof valueB;
    expect(entity.password).toEqual(valueB);
  });

  it('COV-11 should expose the value set in role', () => {
    const entity = makeEntity();
    const valueA = 'teacher';
    const valueB = 'student';

    entity.role = valueA;
    expect(entity.role).toEqual(valueA);

    entity.role = valueB;
    expect(entity.role).toEqual(valueB);
    entity.role = undefined as unknown as typeof valueB;
    expect(entity.role).toEqual(valueB);
  });

  it('COV-11 should expose the value set in accountActivatedAt', () => {
    const entity = makeEntity();
    const valueA = new Date('2026-01-01T00:00:00Z');
    const valueB = new Date('2026-06-01T00:00:00Z');

    entity.accountActivatedAt = valueA;
    expect(entity.accountActivatedAt).toEqual(valueA);

    entity.accountActivatedAt = valueB;
    expect(entity.accountActivatedAt).toEqual(valueB);
    entity.accountActivatedAt = undefined as unknown as typeof valueB;
    expect(entity.accountActivatedAt).toEqual(valueB);
  });
});
