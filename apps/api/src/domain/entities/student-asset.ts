import { Entity } from '@/core/entities/entity';
import { UniqueEntityId } from '@/core/entities/unique-entity-id';
import { ASSET, type Asset } from '@repo/shared';

export { ASSET, type Asset };

export interface StudentAssetProps {
  asset: Asset;
  description: string;
}

export class StudentAsset extends Entity<StudentAssetProps> {
  get asset() {
    return this.props.asset;
  }

  set asset(asset: Asset) {
    if (!asset) {
      return;
    }

    this.props.asset = asset;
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

  static create(props: StudentAssetProps, id?: UniqueEntityId) {
    const teacherCourse = new StudentAsset(props, id);

    return teacherCourse;
  }
}
