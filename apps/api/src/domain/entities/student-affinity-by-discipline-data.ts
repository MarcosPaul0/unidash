import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { Entity } from '@/core/entities/entity';
import {
  HIGH_SCHOOL_DISCIPLINE,
  type HighSchoolDiscipline,
  AFFINITY_LEVEL,
  type AffinityLevel,
} from '@repo/shared';

export {
  HIGH_SCHOOL_DISCIPLINE,
  type HighSchoolDiscipline,
  AFFINITY_LEVEL,
  type AffinityLevel,
};

export interface StudentAffinityByDisciplineDataProps {
  studentIncomingDataId: string;
  discipline: HighSchoolDiscipline;
  affinityLevel: AffinityLevel;
}

export class StudentAffinityByDisciplineData extends Entity<StudentAffinityByDisciplineDataProps> {
  get studentIncomingDataId() {
    return this.props.studentIncomingDataId;
  }

  set studentIncomingDataId(studentIncomingDataId: string) {
    if (!studentIncomingDataId) {
      return;
    }

    this.props.studentIncomingDataId = studentIncomingDataId;
  }

  get discipline() {
    return this.props.discipline;
  }

  set discipline(discipline: HighSchoolDiscipline) {
    if (!discipline) {
      return;
    }

    this.props.discipline = discipline;
  }

  get affinityLevel() {
    return this.props.affinityLevel;
  }

  set affinityLevel(affinityLevel: AffinityLevel) {
    if (!affinityLevel) {
      return;
    }

    this.props.affinityLevel = affinityLevel;
  }

  static create(
    props: StudentAffinityByDisciplineDataProps,
    id?: UniqueEntityId,
  ) {
    const courseStudentsData = new StudentAffinityByDisciplineData(props, id);

    return courseStudentsData;
  }
}
