import { TeachersResponse } from "@repo/shared/responses/teacher.response";

export interface AddTeacherCourseFormProps {
  courseId: string;
  onSearchTeachersOutsideOfCourse: (teachersResponse: TeachersResponse) => void;
  handleOpenTeachersList: () => void;
}
