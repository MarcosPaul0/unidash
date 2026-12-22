import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EditCourseInternshipPage from "./page";

const { getById, getAllByCourse } = vi.hoisted(() => ({
  getById: vi.fn(),
  getAllByCourse: vi.fn(),
}));

vi.mock(
  "@unidash/services/courseInternshipData/courseInternshipData.ssr.service",
  () => ({ CourseInternshipDataSSRService: { getById } })
);

vi.mock("@unidash/services/teacherCourse/teacherCourse.ssr.service", () => ({
  TeacherCoursesSSRService: { getAllByCourse },
}));

vi.mock("@unidash/app/(private)/_components/Toolbar", () => ({
  Toolbar: () => null,
}));

vi.mock("../../_components/EditCourseInternshipDataForm", () => ({
  EditCourseInternshipDataForm: ({
    teachersOptions,
  }: {
    teachersOptions: { label: string; value: string }[];
  }) => <pre>{JSON.stringify(teachersOptions)}</pre>,
}));

describe("EditCourseInternshipPage", () => {
  beforeEach(() => {
    getById.mockResolvedValue({
      courseInternshipData: {
        id: "internship-1",
        courseId: "course-1",
        enterpriseCnpj: null,
      },
    });
    getAllByCourse.mockResolvedValue({
      teacherCourses: [{ name: "Ada", teacherId: "teacher-1" }],
    });
  });

  it("FIX-07 abre a edição com os professores do curso do estágio", async () => {
    render(
      await EditCourseInternshipPage({
        params: Promise.resolve({ courseInternshipDataId: "internship-1" }),
      })
    );

    expect(getAllByCourse).toHaveBeenCalledExactlyOnceWith("course-1");
    expect(
      screen.getByText('[{"label":"Ada","value":"teacher-1"}]')
    ).toBeInTheDocument();
  });
});
