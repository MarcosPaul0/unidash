import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import {
  StudentIncomingData,
  StudentIncomingDataProps,
} from '@/domain/entities/student-incoming-data';

export function makeStudentIncomingData(
  override: Partial<StudentIncomingDataProps> = {},
  id?: UniqueEntityId,
) {
  return StudentIncomingData.create(
    {
      studentId: 'student-1',
      year: 2025,
      semester: 'first',
      workExpectation: 'employmentContract',
      currentEducation: 'technicalInField',
      englishProficiencyLevel: 'intermediate',
      nocturnalPreference: false,
      knowRelatedCourseDifference: true,
      readPedagogicalProject: true,
      cityId: 'city-1',
      ...override,
    },
    id,
  );
}
