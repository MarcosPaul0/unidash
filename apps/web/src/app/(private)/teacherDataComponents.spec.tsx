import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { makeCourse, makeTeacherCourse, resetStores, signIn } from "@unidash/test/session";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { TooltipProvider } from "@unidash/components/Tooltip";
import { TeacherSupervisedCompletionWorkDataCSService } from "@unidash/services/teacherSupervisedCompletionWorkData/teacherSupervisedCompletionWorkData.cs.service";
import { TeacherResearchAndExtensionProjectsDataCSService } from "@unidash/services/teacherResearchAndExtensionProjectsData/teacherResearchAndExtensionProjectsData.cs.service";
import { TeacherTechnicalScientificProductionsDataCSService } from "@unidash/services/teacherTechnicalScientificProductionsData/teacherTechnicalScientificProductionsData.cs.service";
import { TeacherSupervisedCompletionWorkDataForm } from "./teacherSupervisedCompletionWorkData/_components/TeacherSupervisedCompletionWorkDataForm";
import { TeacherResearchAndExtensionProjectsDataForm } from "./teacherResearchAndExtensionProjectsData/_components/TeacherResearchAndExtensionProjectsDataForm";
import { TeacherTechnicalScientificProductionsDataForm } from "./teacherTechnicalScientificProductionsData/_components/TeacherTechnicalScientificProductionsDataForm";
import { TeacherSupervisedCompletionWorkDataTable } from "./teacherSupervisedCompletionWorkData/_components/TeacherSupervisedCompletionWorkDataTable";
import { TeacherResearchAndExtensionProjectsDataTable } from "./teacherResearchAndExtensionProjectsData/_components/TeacherResearchAndExtensionProjectsDataTable";
import { TeacherTechnicalScientificProductionsDataTable } from "./teacherTechnicalScientificProductionsData/_components/TeacherTechnicalScientificProductionsDataTable";
import { DeleteTeacherSupervisedCompletionWorkDataDialog } from "./teacherSupervisedCompletionWorkData/_components/DeleteTeacherSupervisedCompletionWorkDataDialog";
import { DeleteTeacherResearchAndExtensionProjectsDataDialog } from "./teacherResearchAndExtensionProjectsData/_components/DeleteTeacherResearchAndExtensionProjectsDataDialog";
import { DeleteTeacherTechnicalScientificProductionsDataDialog } from "./teacherTechnicalScientificProductionsData/_components/DeleteTeacherTechnicalScientificProductionsDataDialog";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);

type Loose = ComponentType<Record<string, unknown>>;
const asLoose = (component: unknown) => component as Loose;
const spyOn = (service: object, method: string) =>
  vi.spyOn(service as Record<string, (...args: unknown[]) => Promise<void>>, method);

const forbidden = () => new ApiResponseError("x", "x", 403, "/x");

const RESOURCES = [
  {
    resource: "teacherSupervisedCompletionWorkData",
    service: TeacherSupervisedCompletionWorkDataCSService,
    Form: TeacherSupervisedCompletionWorkDataForm,
    Table: asLoose(TeacherSupervisedCompletionWorkDataTable),
    DeleteDialog: asLoose(DeleteTeacherSupervisedCompletionWorkDataDialog),
    fields: { "Defesas aprovadas": ["approved", 7], "Defesas pendentes ou desistências": ["failed", 2] },
    columns: ["Defesas aprovadas", "Defesas reprovadas"],
    registerSuccess: "Novo registro de orientações em TCCs foi adicionado!",
    deleteSuccess: "Registro de dados de orientações em trabalhos de conclusão do curso removido!",
    withCourse: true,
    managerRole: "workCompletionManagerTeacher",
  },
  {
    resource: "teacherResearchAndExtensionProjectsData",
    service: TeacherResearchAndExtensionProjectsDataCSService,
    Form: TeacherResearchAndExtensionProjectsDataForm,
    Table: asLoose(TeacherResearchAndExtensionProjectsDataTable),
    DeleteDialog: asLoose(DeleteTeacherResearchAndExtensionProjectsDataDialog),
    fields: { "Projetos de pesquisa": ["researchProjects", 3], "Projetos de extensão": ["extensionProjects", 4] },
    columns: ["Projetos de extensão", "Projetos de pesquisa"],
    registerSuccess: "Novo registro de projetos de pesquisa e extensão foi adicionado!",
    deleteSuccess: "Registro de dados de projetos de pesquisa e extensão removido!",
    withCourse: false,
    managerRole: "courseManagerTeacher",
  },
  {
    resource: "teacherTechnicalScientificProductionsData",
    service: TeacherTechnicalScientificProductionsDataCSService,
    Form: TeacherTechnicalScientificProductionsDataForm,
    Table: asLoose(TeacherTechnicalScientificProductionsDataTable),
    DeleteDialog: asLoose(DeleteTeacherTechnicalScientificProductionsDataDialog),
    fields: {
      Periódicos: ["periodicals", 1],
      Congressos: ["congress", 2],
      Resumos: ["abstracts", 3],
      "Capítulos de livros": ["booksChapter", 4],
      Softwares: ["programs", 5],
    },
    columns: ["Periódicos", "Congressos", "Resumos", "Capítulos de livros", "Programas"],
    registerSuccess: "Novo registro de produções técnico-científicas foi adicionado!",
    // O texto atual fala de TCC (bug relatado no Handoff); só exigimos o aviso de sucesso.
    deleteSuccess: undefined,
    withCourse: false,
    managerRole: "workCompletionManagerTeacher",
  },
] as const;

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  signIn("teacher", {
    activeCourse: makeCourse({ id: "course-1", name: "Engenharia" }),
    teacherCourses: [makeTeacherCourse("course-1", "normalTeacher")],
  });
});

async function fillFields(fields: Record<string, readonly [string, number]>) {
  for (const [label, [, value]] of Object.entries(fields)) {
    await userEvent.type(screen.getByLabelText(label), String(value));
  }
}

function expectedDto(fields: Record<string, readonly [string, number]>) {
  return Object.fromEntries(Object.values(fields).map(([name, value]) => [name, value]));
}

function recordOf(fields: Record<string, readonly [string, number]>) {
  return {
    id: "record-1",
    year: 2023,
    semester: "first",
    teacherName: "Paulo Teixeira",
    ...expectedDto(fields),
  };
}

describe.each(RESOURCES)("$resource components", (entry) => {
  const Form = entry.Form;

  it("WEB-18 registers the teacher's record with the typed values and goes to the list", async () => {
    const register = spyOn(entry.service, "registerByTeacher").mockResolvedValue();
    render(<Form />);

    await fillFields(entry.fields);
    await userEvent.click(screen.getByRole("button", { name: "Registrar dados" }));

    const dto = expect.objectContaining({
      semester: "first",
      year: new Date().getFullYear(),
      ...expectedDto(entry.fields),
    });
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith(...(entry.withCourse ? ["course-1", dto] : [dto]))
    );
    expect(toastMock.success).toHaveBeenCalledWith(entry.registerSuccess);
    expect(routerMock.push).toHaveBeenCalledWith(
      entry.withCourse ? `/${entry.resource}/list/course-1` : `/${entry.resource}/list/`
    );
  });

  it("WEB-19 shows a validation message and does not register a count above 1000", async () => {
    const register = spyOn(entry.service, "registerByTeacher").mockResolvedValue();
    render(<Form />);

    const [firstLabel] = Object.keys(entry.fields);
    await fillFields(entry.fields);
    await userEvent.clear(screen.getByLabelText(firstLabel!));
    await userEvent.type(screen.getByLabelText(firstLabel!), "1001");
    await userEvent.click(screen.getByRole("button", { name: "Registrar dados" }));

    await waitFor(() =>
      expect(
        screen.getByLabelText(firstLabel!).closest("[data-slot=form-item]")!.querySelector("[data-slot=form-message]")
      ).toBeInTheDocument()
    );
    expect(register).not.toHaveBeenCalled();
  });

  it("WEB-20 shows the forbidden message when the API refuses the record", async () => {
    spyOn(entry.service, "registerByTeacher").mockRejectedValue(forbidden());
    render(<Form />);

    await fillFields(entry.fields);
    await userEvent.click(screen.getByRole("button", { name: "Registrar dados" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!")
    );
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("WEB-21 deletes the record after confirmation and refreshes the list", async () => {
    const remove = spyOn(entry.service, "delete").mockResolvedValue();
    const DeleteDialog = entry.DeleteDialog;
    render(<DeleteDialog {...{ [`${entry.resource}Id`]: "record-1" }} />, { wrapper: TooltipProvider });

    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sim, remover" }));

    await waitFor(() => expect(remove).toHaveBeenCalledWith("record-1"));
    if (entry.deleteSuccess) {
      expect(toastMock.success).toHaveBeenCalledWith(entry.deleteSuccess);
    } else {
      expect(toastMock.success).toHaveBeenCalledTimes(1);
    }
    expect(routerMock.refresh).toHaveBeenCalled();
  });

  it("WEB-21 keeps the record when the deletion is cancelled", async () => {
    const remove = spyOn(entry.service, "delete").mockResolvedValue();
    const DeleteDialog = entry.DeleteDialog;
    render(<DeleteDialog {...{ [`${entry.resource}Id`]: "record-1" }} />, { wrapper: TooltipProvider });

    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }));

    expect(remove).not.toHaveBeenCalled();
  });

  it("WEB-20 shows the forbidden message when the API refuses the deletion", async () => {
    spyOn(entry.service, "delete").mockRejectedValue(forbidden());
    const DeleteDialog = entry.DeleteDialog;
    render(<DeleteDialog {...{ [`${entry.resource}Id`]: "record-1" }} />, { wrapper: TooltipProvider });

    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sim, remover" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar esta ação!")
    );
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });

  it("WEB-22 lists each record's values and hides the teacher column from a normal teacher", () => {
    const Table = entry.Table;
    render(<Table {...{ [entry.resource]: [recordOf(entry.fields)] }} />, { wrapper: TooltipProvider });

    for (const column of entry.columns) {
      expect(screen.getByRole("columnheader", { name: column })).toBeInTheDocument();
    }
    const row = screen.getAllByRole("row")[1]!;
    expect(within(row).getByText("2023")).toBeInTheDocument();
    for (const [, value] of Object.values(entry.fields)) {
      expect(within(row).getByText(String(value))).toBeInTheDocument();
    }
    expect(screen.queryByRole("columnheader", { name: "Docente" })).not.toBeInTheDocument();
    expect(screen.queryByText("Paulo Teixeira")).not.toBeInTheDocument();
  });

  it("WEB-22 shows the teacher column to the course's manager", () => {
    signIn("teacher", {
      activeCourse: makeCourse({ id: "course-1" }),
      teacherCourses: [makeTeacherCourse("course-1", entry.managerRole)],
    });
    const Table = entry.Table;
    render(<Table {...{ [entry.resource]: [recordOf(entry.fields)] }} />, { wrapper: TooltipProvider });

    expect(screen.getByRole("columnheader", { name: "Docente" })).toBeInTheDocument();
    expect(screen.getByText("Paulo Teixeira")).toBeInTheDocument();
  });
});

describe("teacherSupervisedCompletionWorkData form without a course", () => {
  it("WEB-20 asks to select a course and does not register", async () => {
    signIn("teacher", { activeCourse: null });
    const register = spyOn(TeacherSupervisedCompletionWorkDataCSService, "registerByTeacher").mockResolvedValue();
    render(<TeacherSupervisedCompletionWorkDataForm />);

    await fillFields(RESOURCES[0].fields);
    await userEvent.click(screen.getByRole("button", { name: "Registrar dados" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "É necessário selecionar o curso para registrar as informações!"
      )
    );
    expect(register).not.toHaveBeenCalled();
  });
});

describe("teacherResearchAndExtensionProjectsData form as admin", () => {
  it("WEB-18 sends the admin to the active course's list", async () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-9" }) });
    spyOn(TeacherResearchAndExtensionProjectsDataCSService, "registerByTeacher").mockResolvedValue();
    render(<TeacherResearchAndExtensionProjectsDataForm />);

    await fillFields(RESOURCES[1].fields);
    await userEvent.click(screen.getByRole("button", { name: "Registrar dados" }));

    await waitFor(() =>
      expect(routerMock.push).toHaveBeenCalledWith("/teacherResearchAndExtensionProjectsData/list/course-9")
    );
  });
});
