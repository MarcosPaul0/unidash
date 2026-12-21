import { makeStudent } from 'test/factories/make-student';

function makeEntity() {
  return makeStudent();
}

describe('Student entity', () => {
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

  it('COV-11 should expose the value set in matriculation', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.matriculation = valueA;
    expect(entity.matriculation).toEqual(valueA);

    entity.matriculation = valueB;
    expect(entity.matriculation).toEqual(valueB);
    entity.matriculation = undefined as unknown as typeof valueB;
    expect(entity.matriculation).toEqual(valueB);
  });

  it('COV-11 should expose the value set in type', () => {
    const entity = makeEntity();
    const valueA = 'incomingStudent';
    const valueB = 'outgoingStudent';

    entity.type = valueA;
    expect(entity.type).toEqual(valueA);

    entity.type = valueB;
    expect(entity.type).toEqual(valueB);
    entity.type = undefined as unknown as typeof valueB;
    expect(entity.type).toEqual(valueB);
  });

  it('COV-11 should expose the value set in courseId', () => {
    const entity = makeEntity();
    const valueA = 'value-a';
    const valueB = 'value-b';

    entity.courseId = valueA;
    expect(entity.courseId).toEqual(valueA);

    entity.courseId = valueB;
    expect(entity.courseId).toEqual(valueB);
    entity.courseId = undefined as unknown as typeof valueB;
    expect(entity.courseId).toEqual(valueB);
  });
});
