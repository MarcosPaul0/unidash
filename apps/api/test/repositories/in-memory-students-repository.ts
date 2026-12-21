import { Pagination } from "@/core/pagination/pagination";
import {
  StudentsRepository,
  FindAllStudents,
  FindAllStudentsFilters,
} from "@/domain/application/repositories/students-repository";
import { Student } from "@/domain/entities/student";

export class InMemoryStudentsRepository implements StudentsRepository {
  public items: Student[] = [];

  async findById(id: string): Promise<Student | null> {
    const student = this.items.find((item) => item.id.toString() === id);

    if (!student) {
      return null;
    }

    return student;
  }

  async findByStudentId(studentId: string): Promise<Student | null> {
    const student = this.items.find((item) => item.id.toString() === studentId);

    if (!student) {
      return null;
    }

    return student;
  }

  async findByMatriculation(matriculation: string): Promise<Student | null> {
    const student = this.items.find(
      (item) => item.matriculation === matriculation
    );

    if (!student) {
      return null;
    }

    return student;
  }

  async findAll(
    pagination?: Pagination,
    filters?: FindAllStudentsFilters
  ): Promise<FindAllStudents> {
    const filteredStudents = this.items.filter(
      (item) =>
        (filters?.courseId ? item.courseId === filters.courseId : true) &&
        (filters?.type ? item.type === filters.type : true)
    );

    if (!pagination) {
      return {
        students: filteredStudents,
        totalItems: filteredStudents.length,
        totalPages: 1,
      };
    }

    const { page, itemsPerPage } = pagination;
    const currentPage = (page - 1) * itemsPerPage;
    const totalItemsToTake = page * itemsPerPage;

    const students = filteredStudents.slice(currentPage, totalItemsToTake);
    const totalItems = filteredStudents.length;
    const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

    return {
      students,
      totalItems,
      totalPages,
    };
  }

  async save(student: Student): Promise<void> {
    const itemIndex = this.items.findIndex((item) => item.id === student.id);

    this.items[itemIndex] = student;
  }

  async saveMany(students: Student[]): Promise<void> {
    for (const student of students) {
      await this.save(student);
    }
  }

  async create(student: Student) {
    this.items.push(student);
  }

  async createMany(students: Student[]): Promise<void> {
    this.items.push(...students);
  }

  async delete(student: Student): Promise<void> {
    const itemIndex = this.items.findIndex((item) => item.id === student.id);

    this.items.splice(itemIndex, 1);
  }
}
