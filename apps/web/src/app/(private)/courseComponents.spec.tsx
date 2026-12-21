import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { paramsMock, routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import type { HttpStatus } from "@unidash/lib/baseApiClient";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { TooltipProvider } from "@unidash/components/Tooltip";
import { CourseCSService } from "@unidash/services/course/course.cs.service";
import { TeacherCSService } from "@unidash/services/teacher/teacher.cs.service";
import { TeacherCourseCSService } from "@unidash/services/teacherCourse/teacherCourse.cs.service";
import { TeacherCoursesSSRService } from "@unidash/services/teacherCourse/teacherCourse.ssr.service";
import type { TeacherByCourseResponse } from "@repo/shared/responses/teacherCourse.response";
import { RegisterCourseForm } from "./course/_components/RegisterCourseForm";
import { EditCourseForm } from "./course/_components/EditCourseForm";
import { CoursesTable } from "./course/_components/CoursesTable";
import { DeleteCourseDialog } from "./course/_components/DeleteCourseDialog";
import { DeleteTeacherCourseDialog } from "./course/_components/DeleteTeacherCourseDialog";
import { TeacherRoleMenu } from "./course/_components/TeacherRoleMenu";
import { TeacherCourseTable } from "./course/_components/TeacherCourseTable";
import { AddTeacherPopover } from "./course/_components/AddTeacherPopover";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);
vi.mock("@unidash/lib/apiClientSSR", async () => (await import("@unidash/test/apiMocks")).apiClientSSRModule);

const apiError = (status: HttpStatus) => new ApiResponseError("x", "x", status, "/x");

function makeTeacherCourseRow(
  overrides: Partial<TeacherByCourseResponse["teacherCourses"]> = {}
): TeacherByCourseResponse["teacherCourses"] {
  return {
    id: "teacher-course-1",
    name: "Paulo Teixeira",
    email: "paulo@unifei.edu.br",
    role: "teacher",
    isActive: "true",
    accountActivatedAt: "2024-01-01T00:00:00.000Z",
    teacherRole: "normalTeacher",
    teacherId: "teacher-1",
    courseId: "course-1",
    createdAt: "2024-03-10T12:00:00.000Z",
    updatedAt: "2024-03-10T12:00:00.000Z",
    ...overrides,
  };
}

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  signIn("admin", { activeCourse: makeCourse() });
});

async function confirm(trigger: HTMLElement, answer: string) {
  await userEvent.click(trigger);
  await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: answer }));
}

describe("course forms", () => {
  it("WEB-18 registers the course with the typed name and goes to the course list", async () => {
    const register = vi.spyOn(CourseCSService, "register").mockResolvedValue();
    render(<RegisterCourseForm />);

    expect(screen.getByText("Registrar novo curso")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Nome do curso"), "Engenharia Elétrica");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(register).toHaveBeenCalledWith({ name: "Engenharia Elétrica" }));
    expect(toastMock.success).toHaveBeenCalledWith("Curso cadastrado com sucesso");
    expect(routerMock.push).toHaveBeenCalledWith("/course/list");
  });

  it("WEB-20 shows the mapped message when the course already exists", async () => {
    vi.spyOn(CourseCSService, "register").mockRejectedValue(apiError(409));
    render(<RegisterCourseForm />);

    await userEvent.type(screen.getByLabelText("Nome do curso"), "Engenharia Elétrica");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Esse curso já está cadastrado"));
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("WEB-18 opens the edit form with the course's name and saves the new one", async () => {
    const update = vi.spyOn(CourseCSService, "update").mockResolvedValue();
    render(<EditCourseForm course={makeCourse({ id: "course-7", name: "Física" })} />);

    const name = screen.getByLabelText("Nome do curso");
    expect(name).toHaveValue("Física");
    await userEvent.clear(name);
    await userEvent.type(name, "Física Médica");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(update).toHaveBeenCalledWith("course-7", { name: "Física Médica" }));
    expect(toastMock.success).toHaveBeenCalledWith("Curso atualizado com sucesso!");
    expect(routerMock.push).toHaveBeenCalledWith("/course/list");
  });

  it("WEB-20 shows the forbidden message when the edit is refused", async () => {
    vi.spyOn(CourseCSService, "update").mockRejectedValue(apiError(403));
    render(<EditCourseForm course={makeCourse({ id: "course-7", name: "Física" })} />);

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação")
    );
  });
});

describe("course list", () => {
  it("WEB-22 lists each course with its register date and links to its teachers and edit page", () => {
    render(
      <CoursesTable
        courses={[
          makeCourse({ id: "course-1", name: "Física", createdAt: "2024-03-10T12:00:00.000Z" }),
          makeCourse({ id: "course-2", name: "Química" }),
        ]}
      />,
      { wrapper: TooltipProvider }
    );

    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]!).getByText("Física")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("10 de mar. de 2024")).toBeInTheDocument();
    const hrefs = within(rows[1]!)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/course/teachers/course-1", "/course/edit/course-1"]);
    expect(within(rows[2]!).getByText("Química")).toBeInTheDocument();
  });

  it("WEB-21 deletes the course after confirmation and refreshes the list", async () => {
    const remove = vi.spyOn(CourseCSService, "delete").mockResolvedValue();
    render(<DeleteCourseDialog courseId="course-3" />, { wrapper: TooltipProvider });

    await confirm(screen.getByRole("button"), "Sim, remover");

    await waitFor(() => expect(remove).toHaveBeenCalledWith("course-3"));
    expect(toastMock.success).toHaveBeenCalledWith("Courso removido com sucesso!");
    expect(routerMock.refresh).toHaveBeenCalled();
  });

  it("WEB-21 keeps the course when the deletion is cancelled", async () => {
    const remove = vi.spyOn(CourseCSService, "delete").mockResolvedValue();
    render(<DeleteCourseDialog courseId="course-3" />, { wrapper: TooltipProvider });

    await confirm(screen.getByRole("button"), "Cancelar");

    expect(remove).not.toHaveBeenCalled();
  });
});

describe("course teachers", () => {
  it("WEB-22 lists the course's teachers with initials, e-mail, date and role", async () => {
    const getAll = vi.spyOn(TeacherCoursesSSRService, "getAllByCourse").mockResolvedValue({
      teacherCourses: [makeTeacherCourseRow({ teacherRole: "courseManagerTeacher" })],
      totalItems: 1,
      totalPages: 1,
    });

    render(await TeacherCourseTable({ courseId: "course-1" }), { wrapper: TooltipProvider });

    expect(getAll).toHaveBeenCalledWith("course-1");
    const row = screen.getAllByRole("row")[1]!;
    expect(within(row).getByText("PT")).toBeInTheDocument();
    expect(within(row).getByText("Paulo Teixeira")).toBeInTheDocument();
    expect(within(row).getByText("paulo@unifei.edu.br")).toBeInTheDocument();
    expect(within(row).getByText("10 de mar. de 2024")).toBeInTheDocument();
    expect(within(row).getByText("Coord. de Curso")).toBeInTheDocument();
  });

  it("WEB-21 removes the teacher from the course after confirmation", async () => {
    const remove = vi.spyOn(TeacherCourseCSService, "delete").mockResolvedValue();
    render(<DeleteTeacherCourseDialog teacherCourseId="teacher-course-1" />, { wrapper: TooltipProvider });

    await confirm(screen.getByRole("button"), "Sim, excluir");

    await waitFor(() => expect(remove).toHaveBeenCalledWith("teacher-course-1"));
    expect(toastMock.success).toHaveBeenCalledWith("O docente foi excluído do curso!");
    expect(routerMock.refresh).toHaveBeenCalled();
  });

  it("WEB-18 changes the teacher's role from the role menu", async () => {
    const setRole = vi.spyOn(TeacherCourseCSService, "setTeacherCourse").mockResolvedValue();
    render(<TeacherRoleMenu teacherCourse={makeTeacherCourseRow()} />);

    await userEvent.click(screen.getByText("Docente"));
    await userEvent.click(screen.getByRole("button", { name: "Coord. de TCC" }));

    await waitFor(() =>
      expect(setRole).toHaveBeenCalledWith({
        courseId: "course-1",
        teacherId: "teacher-1",
        teacherRole: "workCompletionManagerTeacher",
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith("O papel do docente foi atualizado!");
    expect(routerMock.refresh).toHaveBeenCalled();
  });

  it("WEB-20 shows the mapped message when the role change is refused", async () => {
    vi.spyOn(TeacherCourseCSService, "setTeacherCourse").mockRejectedValue(apiError(403));
    render(<TeacherRoleMenu teacherCourse={makeTeacherCourseRow()} />);

    await userEvent.click(screen.getByText("Docente"));
    await userEvent.click(screen.getByRole("button", { name: "Coord. de Estágio" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar esta ação.")
    );
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });
});

describe("add teacher to course", () => {
  const outsideTeachers = {
    teachers: [
      { id: "teacher-2", name: "Ana Lima", email: "ana@unifei.edu.br" },
      { id: "teacher-3", name: "Bruno Costa", email: "bruno@unifei.edu.br" },
    ],
    totalItems: 2,
    totalPages: 1,
  } as never;

  async function search(term: string) {
    await userEvent.type(screen.getByPlaceholderText("Busque pelo nome ou email do docente"), term);
    await userEvent.click(screen.getByRole("button", { name: "Buscar docente" }));
  }

  it("WEB-18 searches teachers outside the course and adds the chosen one as a normal teacher", async () => {
    paramsMock.current = { courseId: "course-1" };
    const getOutside = vi.spyOn(TeacherCSService, "getAllOutsideCourse").mockResolvedValue(outsideTeachers);
    const setTeacher = vi.spyOn(TeacherCourseCSService, "setTeacherCourse").mockResolvedValue();
    render(<AddTeacherPopover courseId="course-1" />);

    await search("lima");

    expect(getOutside).toHaveBeenCalledWith("course-1", undefined, { email: "lima", name: "lima" });
    await userEvent.click(await screen.findByText("Ana Lima"));

    await waitFor(() =>
      expect(setTeacher).toHaveBeenCalledWith({
        teacherId: "teacher-2",
        courseId: "course-1",
        teacherRole: "normalTeacher",
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith("O docente foi adicionado ao curso!");
    expect(routerMock.refresh).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument());
    expect(screen.getByText("Bruno Costa")).toBeInTheDocument();
  });

  it("WEB-19 does not search with a single character", async () => {
    const getOutside = vi.spyOn(TeacherCSService, "getAllOutsideCourse").mockResolvedValue(outsideTeachers);
    render(<AddTeacherPopover courseId="course-1" />);

    await search("a");

    expect(getOutside).not.toHaveBeenCalled();
  });

  it("WEB-20 shows an empty list when the search fails and a mapped message when adding fails", async () => {
    paramsMock.current = { courseId: "course-1" };
    const getOutside = vi
      .spyOn(TeacherCSService, "getAllOutsideCourse")
      .mockResolvedValueOnce(outsideTeachers)
      .mockRejectedValueOnce(apiError(500));
    vi.spyOn(TeacherCourseCSService, "setTeacherCourse").mockRejectedValue(apiError(404));
    render(<AddTeacherPopover courseId="course-1" />);

    await search("lima");
    await userEvent.click(await screen.findByText("Ana Lima"));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Não foi possível encontrar o docente ou o curso informado.")
    );
    expect(screen.getByText("Ana Lima")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Buscar docente" }));
    await waitFor(() => expect(getOutside).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText("Ana Lima")).not.toBeInTheDocument());
  });
});
