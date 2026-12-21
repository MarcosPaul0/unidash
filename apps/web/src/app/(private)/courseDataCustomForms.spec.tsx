import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { APP_ROUTES } from "@unidash/routes/app.routes";
import { RegisterCourseActiveStudentsDataForm } from "./courseActiveStudentsData/_components/RegisterCourseActiveStudentsDataForm";
import { EditCourseActiveStudentsDataForm } from "./courseActiveStudentsData/_components/EditCourseActiveStudentsDataForm";
import { CourseInternshipDataForm } from "./courseInternshipData/_components/CourseInternshipDataForm";
import { EditCourseInternshipDataForm } from "./courseInternshipData/_components/EditCourseInternshipDataForm";
import { CourseTeacherWorkloadDataForm } from "./courseTeacherWorkloadData/_components/CourseTeacherWorkloadDataForm";
import { EditCourseTeacherWorkloadDataForm } from "./courseTeacherWorkloadData/_components/EditCourseTeacherWorkloadDataForm";
import { CourseActiveStudentsDataCSService } from "@unidash/services/courseActiveStudentsData/courseActiveStudentsData.cs.service";
import { CourseInternshipDataCSService } from "@unidash/services/courseInternshipData/courseInternshipData.cs.service";
import { CourseTeacherWorkloadDataCSService } from "@unidash/services/courseTeacherWorkloadData/courseTeacherWorkloadData.cs.service";
import { CityCSService } from "@unidash/services/city/city.cs.service";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);

const YEAR = new Date().getFullYear();
const TEACHER_ID = "6f1c1f2e-4f6e-4a8b-9d5e-1a2b3c4d5e6f";
const CITY_ID = "7a2d2e3f-5a7f-4b9c-8e6f-2b3c4d5e6f7a";
const TEACHERS = [
  { label: "Prof. Ana", value: TEACHER_ID },
  { label: "Prof. Bruno", value: "8b3e3f4a-6b8a-4cad-9f7a-3c4d5e6f7a8b" },
];

function submitButton() {
  return (screen.getAllByRole("button") as HTMLButtonElement[]).filter((b) => b.type === "submit").at(-1)!;
}

async function pick(label: string, option: string) {
  const trigger = screen.getByText(label).closest('[data-slot="form-item"]')!.querySelector("button")!;
  await userEvent.click(trigger);
  await userEvent.click(await screen.findByRole("option", { name: option }));
}

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
});

describe("course active students forms", () => {
  it("WEB-18 registers the active students of each ingress year the user adds", async () => {
    const register = vi.spyOn(CourseActiveStudentsDataCSService, "register").mockResolvedValue();
    render(<RegisterCourseActiveStudentsDataForm />);

    await userEvent.click(screen.getByRole("button", { name: /Adicionar alunos ativos/ }));
    await userEvent.type(screen.getByLabelText(`Quantos alunos que estão ativos em ${YEAR} ingressaram em ${YEAR}?`), "30");
    await userEvent.type(screen.getByLabelText(`Quantos alunos que estão ativos em ${YEAR} ingressaram em ${YEAR - 1}?`), "20");
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith("course-1", {
        year: YEAR,
        semester: "first",
        activeStudentsByIngress: [
          { ingressYear: YEAR, numberOfStudents: 30 },
          { ingressYear: YEAR - 1, numberOfStudents: 20 },
        ],
      })
    );
    expect(toastMock.success).toHaveBeenCalledTimes(1);
    expect(routerMock.push).toHaveBeenCalledWith(`${APP_ROUTES.private.courseActiveStudentsData}course-1`);
  });

  it("WEB-24 removes the last ingress year and keeps at least one", async () => {
    render(<RegisterCourseActiveStudentsDataForm />);
    const remove = screen.getByRole("button", { name: /Remover alunos ativos/ });
    expect(remove).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: /Adicionar alunos ativos/ }));
    expect(screen.getAllByPlaceholderText("Quantidade de discentes ativos")).toHaveLength(2);
    await userEvent.click(remove);

    expect(screen.getAllByPlaceholderText("Quantidade de discentes ativos")).toHaveLength(1);
    expect(remove).toBeDisabled();
  });

  it("WEB-20 asks for a course and shows the mapped message when the API refuses", async () => {
    vi.spyOn(CourseActiveStudentsDataCSService, "register").mockRejectedValue(
      new ApiResponseError("x", "x", 403, "/x")
    );
    render(<RegisterCourseActiveStudentsDataForm />);
    await userEvent.type(screen.getByPlaceholderText("Quantidade de discentes ativos"), "5");

    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.click(submitButton());
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("É necessário selecionar o curso para registrar as informações!")
    );
  });

  it("WEB-18 updates the record with the active students the user changes", async () => {
    const update = vi.spyOn(CourseActiveStudentsDataCSService, "update").mockResolvedValue();
    render(
      <EditCourseActiveStudentsDataForm
        courseActiveStudentsData={{
          id: "record-1",
          year: 2023,
          semester: "second",
          activeStudents: [
            { ingressYear: 2023, numberOfStudents: 40 },
            { ingressYear: 2022, numberOfStudents: 35 },
          ],
        } as never}
      />
    );
    const [first] = screen.getAllByPlaceholderText("Quantidade de discentes ativos");
    expect(first).toHaveValue(40);

    await userEvent.clear(first);
    await userEvent.type(first, "41");
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("record-1", {
        year: 2023,
        semester: "second",
        activeStudentsByIngress: [
          { ingressYear: 2023, numberOfStudents: 41 },
          { ingressYear: 2022, numberOfStudents: 35 },
        ],
      })
    );
    expect(toastMock.success).toHaveBeenCalledTimes(1);
  });

  it("WEB-24 edit adds the previous ingress year and removes the last one", async () => {
    render(
      <EditCourseActiveStudentsDataForm
        courseActiveStudentsData={{ id: "r", year: 2023, semester: "first", activeStudents: [{ ingressYear: 2023, numberOfStudents: 1 }] } as never}
      />
    );
    const remove = screen.getByRole("button", { name: /Remover alunos ativos/ });
    expect(remove).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: /Adicionar alunos ativos/ }));
    expect(screen.getByLabelText("Quantos alunos que estão ativos em 2023 ingressaram em 2022?")).toBeInTheDocument();

    await userEvent.click(remove);
    expect(screen.getAllByPlaceholderText("Quantidade de discentes ativos")).toHaveLength(1);
  });

  it("WEB-20 edit shows the mapped message when the API refuses", async () => {
    vi.spyOn(CourseActiveStudentsDataCSService, "update").mockRejectedValue(new ApiResponseError("x", "x", 403, "/x"));
    render(
      <EditCourseActiveStudentsDataForm
        courseActiveStudentsData={{ id: "r", year: 2023, semester: "first", activeStudents: [{ ingressYear: 2023, numberOfStudents: 1 }] } as never}
      />
    );

    await userEvent.click(submitButton());

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));
  });

  it("WEB-20 edit asks for a course without an active course", async () => {
    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    const update = vi.spyOn(CourseActiveStudentsDataCSService, "update").mockResolvedValue();
    render(
      <EditCourseActiveStudentsDataForm
        courseActiveStudentsData={{ id: "r", year: 2023, semester: "first", activeStudents: [{ ingressYear: 2023, numberOfStudents: 1 }] } as never}
      />
    );

    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("É necessário selecionar o curso para atualizar as informações!")
    );
    expect(update).not.toHaveBeenCalled();
  });
});

describe("course internship forms", () => {
  it("WEB-18 registers the internship with the advisor, employment type and the city found by name", async () => {
    vi.spyOn(CityCSService, "getAll").mockResolvedValue({ cities: [{ id: CITY_ID, name: "Uberlândia" }] } as never);
    const register = vi.spyOn(CourseInternshipDataCSService, "register").mockResolvedValue();
    render(<CourseInternshipDataForm teachersOptions={TEACHERS} />);

    await userEvent.type(screen.getByPlaceholderText("Informe a matrícula do aluno"), "2024000001");
    await pick("Orientador", "Prof. Ana");
    await userEvent.type(screen.getByPlaceholderText("Informe a atuação"), "Desenvolvedor");
    await userEvent.type(screen.getByPlaceholderText("Informe o número de dias para conclusão"), "120");
    await pick("Tipo de vínculo", "CLT");
    await userEvent.type(screen.getByPlaceholderText("Informe o CNPJ da empresa"), "12345678000199");
    await userEvent.type(screen.getByPlaceholderText("Informe a cidade"), "Uberl");
    await waitFor(() => expect(screen.getByPlaceholderText("Informe a cidade")).toHaveValue("Uberlândia"), { timeout: 2500 });
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith("course-1", {
        year: YEAR,
        semester: "first",
        studentMatriculation: "2024000001",
        advisorId: TEACHER_ID,
        role: "Desenvolvedor",
        conclusionTimeInDays: 120,
        employmentType: "employmentContract",
        enterpriseCnpj: "12345678000199",
        cityId: CITY_ID,
      })
    );
    expect(CityCSService.getAll).toHaveBeenCalledWith({ name: "Uberl" });
    expect(routerMock.push).toHaveBeenCalledWith(`${APP_ROUTES.private.courseInternshipData}course-1`);
  });

  it("WEB-19 does not register without advisor, city and a 14-digit CNPJ", async () => {
    const register = vi.spyOn(CourseInternshipDataCSService, "register").mockResolvedValue();
    render(<CourseInternshipDataForm teachersOptions={TEACHERS} />);

    await userEvent.type(screen.getByPlaceholderText("Informe o CNPJ da empresa"), "123");
    await userEvent.click(submitButton());

    const cnpj = screen.getByPlaceholderText("Informe o CNPJ da empresa").closest('[data-slot="form-item"]')!;
    await waitFor(() => expect(cnpj.querySelector('[data-slot="form-message"]')).not.toBeNull());
    expect(register).not.toHaveBeenCalled();
  });

  it("WEB-20 register shows the mapped message when the API refuses and asks for a course", async () => {
    vi.spyOn(CityCSService, "getAll").mockResolvedValue({ cities: [{ id: CITY_ID, name: "Uberlândia" }] } as never);
    const register = vi.spyOn(CourseInternshipDataCSService, "register").mockRejectedValue(new ApiResponseError("x", "x", 403, "/x"));
    render(<CourseInternshipDataForm teachersOptions={TEACHERS} />);
    await userEvent.type(screen.getByPlaceholderText("Informe a matrícula do aluno"), "2024000001");
    await pick("Orientador", "Prof. Ana");
    await userEvent.type(screen.getByPlaceholderText("Informe a atuação"), "Dev");
    await userEvent.type(screen.getByPlaceholderText("Informe o CNPJ da empresa"), "12345678000199");
    await userEvent.type(screen.getByPlaceholderText("Informe a cidade"), "Uberl");
    await waitFor(() => expect(screen.getByPlaceholderText("Informe a cidade")).toHaveValue("Uberlândia"), { timeout: 2500 });

    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledTimes(2));
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("WEB-24 lists the cities found when the search matches more than one and selects the clicked one", async () => {
    vi.spyOn(CityCSService, "getAll").mockResolvedValue({
      cities: [
        { id: CITY_ID, name: "São Paulo" },
        { id: "c2", name: "São Pedro" },
      ],
    } as never);
    render(<CourseInternshipDataForm teachersOptions={TEACHERS} />);

    await userEvent.type(screen.getByPlaceholderText("Informe a cidade"), "São P");
    await userEvent.click(await screen.findByRole("button", { name: "São Pedro" }, { timeout: 2500 }));

    expect(screen.getByPlaceholderText("Informe a cidade")).toHaveValue("São Pedro");
  });

  it("WEB-24 does not search cities for 3 letters or fewer", async () => {
    const getAll = vi.spyOn(CityCSService, "getAll").mockResolvedValue({ cities: [] } as never);
    render(<CourseInternshipDataForm teachersOptions={TEACHERS} />);

    await userEvent.type(screen.getByPlaceholderText("Informe a cidade"), "Rio");
    await new Promise((resolve) => setTimeout(resolve, 1200));

    expect(getAll).not.toHaveBeenCalled();
  });

  it("WEB-18 updates the internship with the field the user changes", async () => {
    const update = vi.spyOn(CourseInternshipDataCSService, "update").mockResolvedValue();
    const record = {
      id: "record-1",
      year: 2023,
      semester: "second",
      studentMatriculation: "2023000009",
      advisorId: TEACHER_ID,
      role: "Analista",
      conclusionTimeInDays: 90,
      employmentType: "internship",
      enterpriseCnpj: "12345678000199",
      cityId: CITY_ID,
    };
    render(<EditCourseInternshipDataForm teachersOptions={TEACHERS} courseInternshipData={record as never} />);

    await userEvent.clear(screen.getByPlaceholderText("Informe a atuação"));
    await userEvent.type(screen.getByPlaceholderText("Informe a atuação"), "Gerente");
    await userEvent.click(submitButton());

    const { id, ...values } = record;
    await waitFor(() => expect(update).toHaveBeenCalledWith(id, { ...values, role: "Gerente" }));
    expect(toastMock.success).toHaveBeenCalledTimes(1);
  });

  it("FIX-06 registers an internship without CNPJ", async () => {
    vi.spyOn(CityCSService, "getAll").mockResolvedValue({ cities: [{ id: CITY_ID, name: "Uberlândia" }] } as never);
    const register = vi.spyOn(CourseInternshipDataCSService, "register").mockResolvedValue();
    render(<CourseInternshipDataForm teachersOptions={TEACHERS} />);

    await userEvent.type(screen.getByPlaceholderText("Informe a matrícula do aluno"), "2024000001");
    await pick("Orientador", "Prof. Ana");
    await userEvent.type(screen.getByPlaceholderText("Informe a atuação"), "Dev");
    await userEvent.type(screen.getByPlaceholderText("Informe a cidade"), "Uberl");
    await waitFor(() => expect(screen.getByPlaceholderText("Informe a cidade")).toHaveValue("Uberlândia"), { timeout: 2500 });
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith("course-1", expect.objectContaining({ studentMatriculation: "2024000001", enterpriseCnpj: null }))
    );
  });

  it.each([
    ["FIX-07 keeps the CNPJ null when an internship without CNPJ is edited", null],
    ["FIX-14 sends a null CNPJ when the user clears the field", "12345678000195"],
  ])("%s", async (_, enterpriseCnpj) => {
    const update = vi.spyOn(CourseInternshipDataCSService, "update").mockResolvedValue();
    const record = {
      id: "record-1", year: 2023, semester: "second", studentMatriculation: "2023000009", advisorId: TEACHER_ID,
      role: "Analista", conclusionTimeInDays: 90, employmentType: "internship", enterpriseCnpj, cityId: CITY_ID,
    };
    render(<EditCourseInternshipDataForm teachersOptions={TEACHERS} courseInternshipData={record as never} />);

    if (enterpriseCnpj) await userEvent.clear(screen.getByPlaceholderText("Informe o CNPJ da empresa"));
    await userEvent.clear(screen.getByPlaceholderText("Informe a atuação"));
    await userEvent.type(screen.getByPlaceholderText("Informe a atuação"), "Gerente");
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("record-1", expect.objectContaining({ role: "Gerente", enterpriseCnpj: null }))
    );
  });

  it("WEB-20 internship forms show the mapped message when the API refuses and ask for a course", async () => {
    vi.spyOn(CourseInternshipDataCSService, "update").mockRejectedValue(new ApiResponseError("x", "x", 403, "/x"));
    const record = {
      id: "record-1", year: 2023, semester: "second", studentMatriculation: "2023000009", advisorId: TEACHER_ID,
      role: "Analista", conclusionTimeInDays: 90, employmentType: "internship", enterpriseCnpj: "12345678000199", cityId: CITY_ID,
    };
    render(<EditCourseInternshipDataForm teachersOptions={TEACHERS} courseInternshipData={record as never} />);

    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledTimes(2));
    expect(toastMock.error.mock.calls[1][0]).toMatch(/selecionar o curso/);
  });
});

describe("course teacher workload forms", () => {
  it("WEB-18 registers the workload of the teacher the user picks", async () => {
    const register = vi.spyOn(CourseTeacherWorkloadDataCSService, "register").mockResolvedValue();
    render(<CourseTeacherWorkloadDataForm teachersOptions={TEACHERS} />);

    await pick("Docente", "Prof. Ana");
    await userEvent.type(screen.getByPlaceholderText("Carga horária do docente para o curso"), "40");
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith("course-1", { year: YEAR, semester: "first", teacherId: TEACHER_ID, workloadInHours: 40 })
    );
    expect(routerMock.push).toHaveBeenCalledWith(`${APP_ROUTES.private.courseTeacherWorkloadData}course-1`);
  });

  it("WEB-19 does not register without a teacher", async () => {
    const register = vi.spyOn(CourseTeacherWorkloadDataCSService, "register").mockResolvedValue();
    render(<CourseTeacherWorkloadDataForm teachersOptions={TEACHERS} />);

    await userEvent.type(screen.getByPlaceholderText("Carga horária do docente para o curso"), "40");
    await userEvent.click(submitButton());

    const teacher = screen.getByText("Docente").closest('[data-slot="form-item"]')!;
    await waitFor(() => expect(teacher.querySelector('[data-slot="form-message"]')).not.toBeNull());
    expect(register).not.toHaveBeenCalled();
  });

  it("WEB-20 register shows the mapped message when the API refuses and asks for a course", async () => {
    vi.spyOn(CourseTeacherWorkloadDataCSService, "register").mockRejectedValue(new ApiResponseError("x", "x", 403, "/x"));
    render(<CourseTeacherWorkloadDataForm teachersOptions={TEACHERS} />);
    await pick("Docente", "Prof. Ana");
    await userEvent.type(screen.getByPlaceholderText("Carga horária do docente para o curso"), "40");

    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledTimes(2));
  });

  it("WEB-18 updates the workload with the hours the user changes", async () => {
    const update = vi.spyOn(CourseTeacherWorkloadDataCSService, "update").mockResolvedValue();
    render(
      <EditCourseTeacherWorkloadDataForm
        teachersOptions={TEACHERS}
        courseTeacherWorkloadData={{ id: "record-1", year: 2023, semester: "second", teacherId: TEACHER_ID, workloadInHours: 20 } as never}
      />
    );

    const hours = screen.getByPlaceholderText("Carga horária do docente para o curso");
    await userEvent.clear(hours);
    await userEvent.type(hours, "30");
    await userEvent.click(submitButton());

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("record-1", { year: 2023, semester: "second", teacherId: TEACHER_ID, workloadInHours: 30 })
    );
    expect(toastMock.success).toHaveBeenCalledTimes(1);
  });

  it("WEB-20 update shows the mapped message when the API refuses and asks for a course", async () => {
    vi.spyOn(CourseTeacherWorkloadDataCSService, "update").mockRejectedValue(new ApiResponseError("x", "x", 403, "/x"));
    render(
      <EditCourseTeacherWorkloadDataForm
        teachersOptions={TEACHERS}
        courseTeacherWorkloadData={{ id: "record-1", year: 2023, semester: "second", teacherId: TEACHER_ID, workloadInHours: 20 } as never}
      />
    );

    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!"));

    signIn("admin", { activeCourse: null, courses: [makeCourse()] });
    await userEvent.click(submitButton());
    await waitFor(() => expect(toastMock.error).toHaveBeenCalledTimes(2));
  });
});
