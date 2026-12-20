import { UserRole } from "./admin.response";

import { STUDENT_TYPE, type StudentType } from "../constants/student-type";
export { STUDENT_TYPE, type StudentType };

export interface StudentResponse {
  student: {
    id: string;
    name: string;
    email: string;
    password: string;
    role: UserRole;
    accountActivatedAt?: string | null;
    createdAt: string;
    updatedAt?: string | null;
    courseId: string;
    matriculation: string;
    type: StudentType;
  };
}

export interface StudentsResponse {
  students: StudentResponse["student"][];
  totalItems: number;
  totalPages: number;
}
