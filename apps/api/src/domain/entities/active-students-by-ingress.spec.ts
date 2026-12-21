import { ActiveStudentsByIngress } from './active-students-by-ingress';

function makeEntity() {
  return ActiveStudentsByIngress.create({ ingressYear: 2020, numberOfStudents: 10 });
}

describe('ActiveStudentsByIngress entity', () => {
  it('COV-17 should store 0 in ingressYear', () => {
    const entity = makeEntity();

    entity.ingressYear = 5;
    expect(entity.ingressYear).toBe(5);

    entity.ingressYear = 0;
    expect(entity.ingressYear).toBe(0);
  });

  it('COV-17 should store 0 in numberOfStudents', () => {
    const entity = makeEntity();

    entity.numberOfStudents = 5;
    expect(entity.numberOfStudents).toBe(5);

    entity.numberOfStudents = 0;
    expect(entity.numberOfStudents).toBe(0);
  });
});
