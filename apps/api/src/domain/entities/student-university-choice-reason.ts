import { Entity } from '@/core/entities/entity';
import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import {
  UNIVERSITY_CHOICE_REASON,
  type UniversityChoiceReason,
} from '@repo/shared';

export { UNIVERSITY_CHOICE_REASON, type UniversityChoiceReason };

export interface StudentUniversityChoiceReasonProps {
  choiceReason: UniversityChoiceReason;
  description: string;
}

export class StudentUniversityChoiceReason extends Entity<StudentUniversityChoiceReasonProps> {
  get universityReason() {
    return this.props.choiceReason;
  }

  set universityReason(universityReason: UniversityChoiceReason) {
    if (!universityReason) {
      return;
    }

    this.props.choiceReason = universityReason;
  }

  get description() {
    return this.props.description;
  }

  set description(description: string) {
    if (!description) {
      return;
    }

    this.props.description = description;
  }

  static create(
    props: StudentUniversityChoiceReasonProps,
    id?: UniqueEntityId,
  ) {
    const teacherCourse = new StudentUniversityChoiceReason(props, id);

    return teacherCourse;
  }
}
