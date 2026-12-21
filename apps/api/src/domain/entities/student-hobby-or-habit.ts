import { Entity } from '@/core/entities/entity';
import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { HOBBY_OR_HABIT, type HobbyOrHabit } from '@repo/shared';

export { HOBBY_OR_HABIT, type HobbyOrHabit };

export interface StudentHobbyOrHabitProps {
  hobbyOrHabit: HobbyOrHabit;
  description: string;
}

export class StudentHobbyOrHabit extends Entity<StudentHobbyOrHabitProps> {
  get hobbyOrHabit() {
    return this.props.hobbyOrHabit;
  }

  set hobbyOrHabit(hobbyOrHabit: HobbyOrHabit) {
    if (!hobbyOrHabit) {
      return;
    }

    this.props.hobbyOrHabit = hobbyOrHabit;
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

  static create(props: StudentHobbyOrHabitProps, id?: UniqueEntityId) {
    const teacherCourse = new StudentHobbyOrHabit(props, id);

    return teacherCourse;
  }
}
