import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Can } from ".";
import {
  makeCourse,
  makeTeacherCourse,
  resetStores,
  signIn,
} from "@unidash/test/session";

function renderCan(props: Omit<Parameters<typeof Can>[0], "children">) {
  return render(
    <Can {...props}>
      <button>Excluir registro</button>
    </Can>
  );
}

describe("Can", () => {
  beforeEach(() => resetStores());

  it("WEB-24 hides its children from an unauthenticated user", () => {
    renderCan({ allowedRoles: ["admin", "teacher"] });

    expect(screen.queryByRole("button", { name: "Excluir registro" })).toBeNull();
  });

  it("WEB-24 shows its children to an allowed admin", () => {
    signIn("admin");

    renderCan({
      allowedRoles: ["admin", "teacher"],
      allowedTeacherRoles: ["courseManagerTeacher"],
    });

    expect(
      screen.getByRole("button", { name: "Excluir registro" })
    ).toBeInTheDocument();
  });

  it("WEB-24 hides its children from a role that is not allowed", () => {
    signIn("student");

    renderCan({ allowedRoles: ["admin", "teacher"] });

    expect(screen.queryByRole("button", { name: "Excluir registro" })).toBeNull();
  });

  it("WEB-24 shows its children to a teacher whose role in the active course is allowed", () => {
    const course = makeCourse();
    signIn("teacher", {
      activeCourse: course,
      teacherCourses: [makeTeacherCourse(course.id, "courseManagerTeacher")],
    });

    renderCan({
      allowedRoles: ["admin", "teacher"],
      allowedTeacherRoles: ["courseManagerTeacher"],
    });

    expect(
      screen.getByRole("button", { name: "Excluir registro" })
    ).toBeInTheDocument();
  });

  it("WEB-24 hides its children from a teacher whose role in the active course is not allowed", () => {
    const course = makeCourse();
    signIn("teacher", {
      activeCourse: course,
      teacherCourses: [makeTeacherCourse(course.id, "normalTeacher")],
    });

    renderCan({
      allowedRoles: ["admin", "teacher"],
      allowedTeacherRoles: ["courseManagerTeacher"],
    });

    expect(screen.queryByRole("button", { name: "Excluir registro" })).toBeNull();
  });
});
