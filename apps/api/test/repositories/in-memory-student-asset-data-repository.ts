import { StudentAssetDataRepository } from '@/domain/application/repositories/student-asset-data-repository';
import { StudentAssetData } from '@/domain/entities/student-asset-data';
import { StudentAsset } from '@/domain/entities/student-asset';

export class InMemoryStudentAssetDataRepository implements StudentAssetDataRepository {
  public items: StudentAssetData[] = [];
  public options: StudentAsset[] = [];

  async createMany(data: StudentAssetData[]): Promise<void> {
    this.items.push(...data);
  }

  async findAssetById(id: string): Promise<StudentAsset | null> {
    return this.options.find((option) => option.id.toString() === id) ?? null;
  }
}
