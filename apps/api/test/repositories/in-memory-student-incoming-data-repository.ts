import { Pagination } from '@/core/pagination/pagination';
import { FindForIndicatorsFilter } from '@/domain/application/repositories/course-coordination-data-repository';
import {
  FindAllStudentIncomingData,
  FindAllStudentIncomingDataFilter,
  StudentIncomingDataRepository,
} from '@/domain/application/repositories/student-incoming-data-repository';
import { StudentIncomingData } from '@/domain/entities/student-incoming-data';
import { InMemoryStudentsRepository } from './in-memory-students-repository';

export class InMemoryStudentIncomingDataRepository
  implements StudentIncomingDataRepository
{
  public items: StudentIncomingData[] = [];

  constructor(private studentsRepository: InMemoryStudentsRepository) {}

  private belongsToCourse(item: StudentIncomingData, courseId: string) {
    const student = this.studentsRepository.items.find(
      (student) => student.id.toString() === item.studentId,
    );

    return student?.courseId === courseId;
  }

  async findById(id: string): Promise<StudentIncomingData | null> {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findByStudentId(
    studentId: string,
  ): Promise<StudentIncomingData | null> {
    return this.items.find((item) => item.studentId === studentId) ?? null;
  }

  async findAll(
    courseId: string,
    { page, itemsPerPage }: Pagination = { page: 1, itemsPerPage: 10 },
    filters: FindAllStudentIncomingDataFilter = {},
  ): Promise<FindAllStudentIncomingData> {
    const filtered = this.items.filter(
      (item) =>
        this.belongsToCourse(item, courseId) &&
        (filters.semester ? item.semester === filters.semester : true) &&
        (filters.year ? item.year === filters.year : true),
    );

    return {
      studentIncomingData: filtered.slice(
        (page - 1) * itemsPerPage,
        page * itemsPerPage,
      ),
      totalItems: filtered.length,
      totalPages: Math.ceil(filtered.length / itemsPerPage),
    };
  }

  async findForIndicators(
    courseId: string,
    filters?: FindForIndicatorsFilter,
  ): Promise<StudentIncomingData[]> {
    return this.items.filter(
      (item) =>
        this.belongsToCourse(item, courseId) &&
        (filters?.semester ? item.semester === filters.semester : true) &&
        (filters?.year ? item.year === filters.year : true) &&
        (filters?.yearFrom ? item.year > filters.yearFrom : true) &&
        (filters?.yearTo ? item.year < filters.yearTo : true),
    );
  }

  async create(
    studentIncomingData: StudentIncomingData,
  ): Promise<StudentIncomingData> {
    this.items.push(studentIncomingData);

    return studentIncomingData;
  }

  async delete(studentIncomingData: StudentIncomingData): Promise<void> {
    this.items = this.items.filter(
      (item) => !item.id.equals(studentIncomingData.id),
    );
  }
}
