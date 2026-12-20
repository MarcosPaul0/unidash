import { Entity } from '@/core/entities/entity';
import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { TECHNOLOGY, type Technology } from '@repo/shared';

export { TECHNOLOGY, type Technology };

export interface StudentTechnologyProps {
  technology: Technology;
  description: string;
}

export class StudentTechnology extends Entity<StudentTechnologyProps> {
  get technology() {
    return this.props.technology;
  }

  set technology(technology: Technology) {
    if (!technology) {
      return;
    }

    this.props.technology = technology;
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

  static create(props: StudentTechnologyProps, id?: UniqueEntityId) {
    const teacherCourse = new StudentTechnology(props, id);

    return teacherCourse;
  }
}
