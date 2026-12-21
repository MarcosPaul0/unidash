import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { TeacherCSService } from "@unidash/services/teacher/teacher.cs.service";
import { StudentCSService } from "@unidash/services/student/student.cs.service";
import { RegisterTeacherForm } from "./teacher/_components/RegisterTeacherForm";
import { EditTeacherForm } from "./teacher/_components/EditTeacherForm";
import { DeleteTeacherDialog } from "./teacher/_components/DeleteTeacherDialog";
import { TeachersTable } from "./teacher/_components/TeachersTable";
import { RegisterStudentForm } from "./student/_components/RegisterStudentForm";
import { EditStudentForm } from "./student/_components/EditStudentForm";
import { DeleteStudentDialog } from "./student/_components/DeleteStudentDialog";
import { StudentsTable } from "./student/_components/StudentsTable";
import { TooltipProvider } from "@unidash/components/Tooltip";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);

const forbidden = () => new ApiResponseError("x", "x", 403, "/x");

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  signIn("admin", { activeCourse: makeCourse({ id: "course-1", name: "Engenharia" }) });
});

async function confirmDelete(trigger: HTMLElement, answer: "Sim, remover" | "Cancelar") {
  await userEvent.click(trigger);
  await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: answer }));
}

describe("teacher components", () => {
  it("WEB-18 registers the teacher with name, e-mail and password and goes to the list", async () => {
    const register = vi.spyOn(TeacherCSService, "register").mockResolvedValue();
    render(<RegisterTeacherForm />);

    await userEvent.type(screen.getByLabelText("Nome"), "João Lima");
    await userEvent.type(screen.getByLabelText("E-mail"), "joao@unifei.edu.br");
    await userEvent.type(screen.getByLabelText("Senha"), "secret-123");
    await userEvent.type(screen.getByLabelText("Confirmar senha"), "secret-123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar docente" }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        name: "João Lima",
        email: "joao@unifei.edu.br",
        password: "secret-123",
        passwordConfirmation: "secret-123",
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith("Docente cadastrado com sucesso");
    expect(routerMock.push).toHaveBeenCalledWith("/teacher/list");
  });

  it("WEB-19 shows that the passwords differ and does not register", async () => {
    const register = vi.spyOn(TeacherCSService, "register").mockResolvedValue();
    render(<RegisterTeacherForm />);

    await userEvent.type(screen.getByLabelText("Nome"), "João Lima");
    await userEvent.type(screen.getByLabelText("E-mail"), "joao@unifei.edu.br");
    await userEvent.type(screen.getByLabelText("Senha"), "secret-123");
    await userEvent.type(screen.getByLabelText("Confirmar senha"), "other-123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar docente" }));

    expect(await screen.findByText("As senhas não coincidem")).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it("WEB-20 shows the mapped message when the e-mail is already registered", async () => {
    vi.spyOn(TeacherCSService, "register").mockRejectedValue(new ApiResponseError("x", "x", 409, "/x"));
    render(<RegisterTeacherForm />);
    await userEvent.type(screen.getByLabelText("Nome"), "João Lima");
    await userEvent.type(screen.getByLabelText("E-mail"), "joao@unifei.edu.br");
    await userEvent.type(screen.getByLabelText("Senha"), "secret-123");
    await userEvent.type(screen.getByLabelText("Confirmar senha"), "secret-123");

    await userEvent.click(screen.getByRole("button", { name: "Cadastrar docente" }));

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Já existe um usuário registrado com esse e-mail"));
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  const TEACHER = {
    id: "teacher-1",
    name: "João Lima",
    email: "joao@unifei.edu.br",
    isActive: true,
    createdAt: "2024-01-15T12:00:00.000Z",
  };

  it("WEB-18 edits the teacher name and status, showing the e-mail read-only", async () => {
    const update = vi.spyOn(TeacherCSService, "updateForAdmin").mockResolvedValue();
    render(<EditTeacherForm teacher={TEACHER as never} />);
    expect(screen.getByDisplayValue("joao@unifei.edu.br")).toBeDisabled();

    await userEvent.clear(screen.getByLabelText("Nome"));
    await userEvent.type(screen.getByLabelText("Nome"), "João Souza");
    await userEvent.click(screen.getByRole("switch"));
    await userEvent.click(screen.getByRole("button", { name: "Atualizar docente" }));

    await waitFor(() => expect(update).toHaveBeenCalledWith("teacher-1", { name: "João Souza", isActive: false }));
    expect(toastMock.success).toHaveBeenCalledWith("Docente atualizado!");
  });

  it("WEB-20 shows the mapped message when the teacher update is refused", async () => {
    vi.spyOn(TeacherCSService, "updateForAdmin").mockRejectedValue(forbidden());
    render(<EditTeacherForm teacher={TEACHER as never} />);

    await userEvent.click(screen.getByRole("button", { name: "Atualizar docente" }));

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));
  });

  it("WEB-21 deletes the teacher on confirm and not on cancel", async () => {
    const remove = vi.spyOn(TeacherCSService, "delete").mockResolvedValue();
    render(<DeleteTeacherDialog teacherId="teacher-1" />);

    await confirmDelete(screen.getByRole("button"), "Cancelar");
    expect(remove).not.toHaveBeenCalled();

    await confirmDelete(screen.getByRole("button"), "Sim, remover");
    await waitFor(() => expect(remove).toHaveBeenCalledWith("teacher-1"));
    expect(toastMock.success).toHaveBeenCalledWith("O docente foi excluído!");
    expect(routerMock.refresh).toHaveBeenCalledTimes(1);
  });

  it("WEB-20 shows the mapped message when the teacher delete is refused", async () => {
    vi.spyOn(TeacherCSService, "delete").mockRejectedValue(forbidden());
    render(<DeleteTeacherDialog teacherId="teacher-1" />);

    await confirmDelete(screen.getByRole("button"), "Sim, remover");

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar esta ação."));
  });

  it("WEB-22 lists each teacher with initials, e-mail, status, register date and edit link", () => {
    render(<TeachersTable teachers={[TEACHER, { ...TEACHER, id: "teacher-2", name: "Ana", email: "ana@x.com", isActive: false }] as never} />, {
      wrapper: TooltipProvider,
    });

    const [, first, second] = screen.getAllByRole("row");
    expect(first).toHaveTextContent("JL");
    expect(first).toHaveTextContent("joao@unifei.edu.br");
    expect(first).toHaveTextContent("Em atividade");
    expect(first).toHaveTextContent("15 de jan. de 2024");
    expect(within(first).getByRole("link")).toHaveAttribute("href", "/teacher/edit/teacher-1");
    expect(second).toHaveTextContent("AN");
    expect(second).toHaveTextContent("Inativo");
  });
});

describe("student components", () => {
  async function fillStudent() {
    await userEvent.type(screen.getByLabelText("Nome"), "Ana Souza");
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@unifei.edu.br");
    await userEvent.type(screen.getByLabelText("Matrícula"), "2024000001");
  }

  it("WEB-18 registers the student in the active course and goes to its list", async () => {
    const register = vi.spyOn(StudentCSService, "register").mockResolvedValue();
    render(<RegisterStudentForm />);

    await fillStudent();
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Egressante" }));
    await userEvent.click(screen.getByRole("button", { name: "Registrar aluno" }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith("course-1", {
        name: "Ana Souza",
        email: "ana@unifei.edu.br",
        matriculation: "2024000001",
        type: "outgoingStudent",
      })
    );
    expect(toastMock.success).toHaveBeenCalledWith("Aluno registrado com sucesso!");
    expect(routerMock.push).toHaveBeenCalledWith("/student/list/course-1");
  });

  it("WEB-19 shows the matriculation message and does not register a short matriculation", async () => {
    const register = vi.spyOn(StudentCSService, "register").mockResolvedValue();
    render(<RegisterStudentForm />);
    await userEvent.type(screen.getByLabelText("Nome"), "Ana Souza");
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@unifei.edu.br");
    await userEvent.type(screen.getByLabelText("Matrícula"), "123");

    await userEvent.click(screen.getByRole("button", { name: "Registrar aluno" }));

    expect(await screen.findByText("Deve ter no mínimo 10 caracteres")).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it("WEB-20 shows the mapped message for a duplicated student and asks for a course without one", async () => {
    const register = vi.spyOn(StudentCSService, "register").mockRejectedValue(new ApiResponseError("x", "x", 409, "/x"));
    render(<RegisterStudentForm />);
    await fillStudent();

    await userEvent.click(screen.getByRole("button", { name: "Registrar aluno" }));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Esse usuário já foi registrado! Verifique a matrícula e o e-mail enviado.")
    );

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.click(screen.getByRole("button", { name: "Registrar aluno" }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("É necessário selecionar o curso para registrar o aluno!"));
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("WEB-18 uploads the dropped PDF for the active course, clearing the incoming students", async () => {
    const upload = vi.spyOn(StudentCSService, "uploadIncomingStudentsPdf").mockResolvedValue();
    const { container } = render(<RegisterStudentForm />);
    const pdf = new File(["%PDF"], "alunos.pdf", { type: "application/pdf" });

    await userEvent.upload(container.querySelector('input[type="file"]')!, pdf);

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    const formData = upload.mock.calls[0][0] as FormData;
    expect(formData.get("incomingStudentsPdf")).toBeInstanceOf(File);
    expect((formData.get("incomingStudentsPdf") as File).name).toBe("alunos.pdf");
    expect(formData.get("courseId")).toBe("course-1");
    expect(formData.get("clearIncomingStudents")).toBe("true");
    expect(routerMock.push).toHaveBeenCalledWith("/student/list/course-1");
  });

  it("WEB-20 shows the mapped message when the upload fails and asks for a course without one", async () => {
    const upload = vi.spyOn(StudentCSService, "uploadIncomingStudentsPdf").mockRejectedValue(new ApiResponseError("x", "x", 400, "/x"));
    const { container } = render(<RegisterStudentForm />);
    const input = () => container.querySelector('input[type="file"]') as HTMLInputElement;

    await userEvent.upload(input(), new File(["%PDF"], "a.pdf", { type: "application/pdf" }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Ocorreu algum erro ao registrar o aluno!"));

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.upload(input(), new File(["%PDF"], "b.pdf", { type: "application/pdf" }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("É necessário selecionar o curso para registrar o aluno!"));
    expect(upload).toHaveBeenCalledTimes(1);
  });

  const STUDENT = {
    id: "student-1",
    name: "Ana Souza",
    email: "ana@unifei.edu.br",
    matriculation: "2024000001",
    type: "incomingStudent",
    createdAt: "2024-01-15T12:00:00.000Z",
  };

  it("WEB-18 edits name, matriculation and type of the student", async () => {
    const update = vi.spyOn(StudentCSService, "update").mockResolvedValue();
    render(<EditStudentForm student={STUDENT as never} />);
    expect(screen.getByDisplayValue("ana@unifei.edu.br")).toBeDisabled();

    await userEvent.clear(screen.getByLabelText("Nome"));
    await userEvent.type(screen.getByLabelText("Nome"), "Ana Lima");
    await userEvent.click(screen.getByRole("button", { name: "Atualizar aluno" }));

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("student-1", { name: "Ana Lima", matriculation: "2024000001", type: "incomingStudent" })
    );
    expect(toastMock.success).toHaveBeenCalledWith("Aluno atualizado com sucesso!");
  });

  it("WEB-20 shows the mapped message when the student update is refused", async () => {
    vi.spyOn(StudentCSService, "update").mockRejectedValue(forbidden());
    render(<EditStudentForm student={STUDENT as never} />);

    await userEvent.click(screen.getByRole("button", { name: "Atualizar aluno" }));

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));
  });

  it("WEB-21 deletes the student on confirm and shows the mapped message when refused", async () => {
    const remove = vi.spyOn(StudentCSService, "delete").mockResolvedValueOnce().mockRejectedValueOnce(forbidden());
    render(<DeleteStudentDialog studentId="student-1" />);

    await confirmDelete(screen.getByRole("button"), "Sim, remover");
    await waitFor(() => expect(remove).toHaveBeenCalledWith("student-1"));
    expect(toastMock.success).toHaveBeenCalledWith("Aluno removido!");
    expect(routerMock.refresh).toHaveBeenCalledTimes(1);

    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sim, remover" }));
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar esta ação."));
  });

  it("WEB-22 lists each student with initials, e-mail, matriculation, type, date and edit link", () => {
    render(
      <StudentsTable
        students={[STUDENT, { ...STUDENT, id: "student-2", type: "regularStudent" }, { ...STUDENT, id: "student-3", type: "outgoingStudent" }] as never}
      />,
      { wrapper: TooltipProvider }
    );

    const [, first, second, third] = screen.getAllByRole("row");
    expect(first).toHaveTextContent("AS");
    expect(first).toHaveTextContent("2024000001");
    expect(first).toHaveTextContent("Ingressante");
    expect(first).toHaveTextContent("15 de jan. de 2024");
    expect(within(first).getByRole("link")).toHaveAttribute("href", "/student/edit/student-1");
    expect(second).toHaveTextContent("Regular");
    expect(third).toHaveTextContent("Egressante");
  });
});
