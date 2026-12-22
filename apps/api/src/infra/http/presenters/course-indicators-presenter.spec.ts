import { ActiveStudentsByIngress } from '@/domain/entities/active-students-by-ingress';
import { makeCourseActiveStudentsData } from 'test/factories/make-course-active-students-data';
import { makeCourseDepartureData } from 'test/factories/make-course-departure-data';
import { makeCourseRegistrationLockData } from 'test/factories/make-course-registration-lock-data';
import { makeCourseStudentsData } from 'test/factories/make-course-students-data';
import { CourseIndicatorsPresenter } from './course-indicators-presenter';

function presentYearWithActiveStudents(activeStudents: number[] | null) {
  const { complements } = CourseIndicatorsPresenter.toHTTP({
    courseStudentsData: [
      makeCourseStudentsData({
        year: 2023,
        entrants: 40,
        vacancies: 40,
        subscribers: 200,
      }),
    ],
    courseDepartureData: [
      makeCourseDepartureData({
        year: 2023,
        semester: 'first',
        completed: 10,
        dropouts: 16,
        withdrawals: 4,
        removals: 1,
        transfers: 50,
      }),
      makeCourseDepartureData({
        year: 2023,
        semester: 'second',
        completed: 10,
        dropouts: 0,
        withdrawals: 3,
        removals: 0,
        transfers: 50,
      }),
    ],
    courseRegistrationLockData: [
      makeCourseRegistrationLockData({ year: 2023 }),
    ],
    courseTeacherWorkloadData: [],
    courseActiveStudentsData: activeStudents
      ? [
          makeCourseActiveStudentsData({
            year: 2023,
            activeStudentsByIngress: activeStudents.map((numberOfStudents, i) =>
              ActiveStudentsByIngress.create({
                ingressYear: 2020 + i,
                numberOfStudents,
              }),
            ),
          }),
        ]
      : [],
  });

  return complements['2023'];
}

describe('CourseIndicatorsPresenter', () => {
  it('FIX-01 returns a null dropout rate when the year has no active students record', () => {
    expect(presentYearWithActiveStudents(null)).toEqual({
      dropoutRate: null,
      successRate: 0.5,
      applicantsToSeatRatio: 5,
      occupancyRate: 1,
    });
  });

  it('FIX-01 returns a null dropout rate when the active students total is 0', () => {
    expect(presentYearWithActiveStudents([0, 0]).dropoutRate).toBeNull();
  });

  it('FIX-02 divides dropouts, withdrawals and removals by the active students total', () => {
    expect(presentYearWithActiveStudents([60, 36]).dropoutRate).toBe(24 / 96);
  });
});
