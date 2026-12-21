import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import type { HttpStatus } from "@unidash/lib/baseApiClient";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { TooltipProvider } from "@unidash/components/Tooltip";
import { CityCSService } from "@unidash/services/city/city.cs.service";
import { StudentIncomingDataCSService } from "@unidash/services/studentIncomingData/studentIncomingData.cs.service";
import { StudentIncomingDataForm } from "./studentIncomingData/_components/StudentIncomingDataForm";
import { StudentIncomingDataTable } from "./studentIncomingData/_components/StudentIncomingDataTable";
import { DeleteStudentIncomingDataDialog } from "./studentIncomingData/_components/DeleteStudentIncomingDataDialog";
import { StudentIncomingDialog } from "./studentIncomingData/_components/StudentIncomingDialog";
import { WorkExpectationTag } from "./studentIncomingData/_components/WorkExpectationTag";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);

const CITY_ID = "4f1c2b8e-2a7d-4d6b-9c1e-0b5a6f7e8d9c";
const DISCIPLINES = [
  "mathematics",
  "portuguese",
  "chemical",
  "history",
  "physical",
  "geography",
  "biology",
  "english",
  "technology",
];

const apiError = (status: HttpStatus) => new ApiResponseError("x", "x", status, "/x");

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  signIn("student", { activeCourse: makeCourse() });
});

async function chooseCity() {
  vi.spyOn(CityCSService, "getAll").mockResolvedValue({ cities: [{ id: CITY_ID, name: "Itajubá" }] } as never);
  await userEvent.type(screen.getByPlaceholderText("Informe a cidade"), "Itaj");
  await waitFor(() => expect(screen.getByPlaceholderText("Informe a cidade")).toHaveValue("Itajubá"), {
    timeout: 2500,
  });
}

async function answerSurvey() {
  await chooseCity();
  await userEvent.click(screen.getByLabelText("Formação técnica na área do curso"));
  await userEvent.click(screen.getByLabelText("Fluente (leitura, escrita e conversação)."));
  await userEvent.click(screen.getByLabelText("Área acadêmica"));
  await userEvent.click(screen.getAllByLabelText("Sim")[0]!);
  await userEvent.click(screen.getAllByLabelText("Sim")[2]!);
  await userEvent.click(screen.getAllByLabelText("Muita")[0]!);
  await userEvent.click(screen.getByLabelText("Leituras"));
  await userEvent.click(screen.getByLabelText("Renome da UNIFEI"));
  await userEvent.click(screen.getByLabelText("Notebook"));
}

const expectedAnswers = {
  workExpectation: "academicCareer",
  currentEducation: "technicalInField",
  englishProficiencyLevel: "fluent",
  nocturnalPreference: true,
  knowRelatedCourseDifference: false,
  readPedagogicalProject: true,
  affinityByDisciplines: DISCIPLINES.map((discipline, index) => ({
    discipline,
    affinityLevel: index === 0 ? "high" : "low",
  })),
  cityId: CITY_ID,
  assets: ["laptop"],
  courseChoiceReasons: [],
  hobbyOrHabits: ["reading"],
  technologies: [],
  universityChoiceReasons: ["reputation"],
};

describe("student incoming survey form", () => {
  it("WEB-18 registers the logged student's answers for the current period and goes to the dashboard", async () => {
    const register = vi.spyOn(StudentIncomingDataCSService, "register").mockResolvedValue();
    render(<StudentIncomingDataForm />);

    await answerSurvey();
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith({
        ...expectedAnswers,
        year: new Date().getFullYear(),
        semester: "first",
      })
    );
    expect(toastMock.success).toHaveBeenCalled();
    expect(routerMock.push).toHaveBeenCalledWith("/dashboard");
  }, 15000);

  it("WEB-18 sends the answers with the e-mail token when the survey comes from the public link", async () => {
    const register = vi.spyOn(StudentIncomingDataCSService, "register").mockResolvedValue();
    const registerFromEmail = vi.spyOn(StudentIncomingDataCSService, "registerFromEmail").mockResolvedValue();
    render(<StudentIncomingDataForm incomingStudentToken="token-123" />);

    await answerSurvey();
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(registerFromEmail).toHaveBeenCalledWith("token-123", expectedAnswers));
    expect(register).not.toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalled();
  }, 15000);

  it("WEB-19 does not send the survey without the city of origin", async () => {
    const register = vi.spyOn(StudentIncomingDataCSService, "register").mockResolvedValue();
    render(<StudentIncomingDataForm />);

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(
        screen.getByPlaceholderText("Informe a cidade").closest("[data-slot=form-item]")!.querySelector("[data-slot=form-message]")
      ).toBeInTheDocument()
    );
    expect(register).not.toHaveBeenCalled();
  });

  it("WEB-20 shows the forbidden message when the API refuses the survey", async () => {
    vi.spyOn(StudentIncomingDataCSService, "register").mockRejectedValue(apiError(403));
    render(<StudentIncomingDataForm />);

    await chooseCity();
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Você não tem permissão para realizar essa operação!")
    );
    expect(routerMock.push).not.toHaveBeenCalled();
  });
});

describe("student incoming list", () => {
  const records = [
    {
      id: "incoming-1",
      year: 2024,
      semester: "first",
      nocturnalPreference: true,
      readPedagogicalProject: false,
      workExpectation: "publicSector",
    },
  ] as never;

  it("WEB-22 lists each answer as yes/no and the work expectation label, with actions for the admin", () => {
    signIn("admin");
    render(<StudentIncomingDataTable studentIncomingData={records} />, { wrapper: TooltipProvider });

    const row = screen.getAllByRole("row")[1]!;
    const cells = within(row).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("2024");
    expect(cells[2]).toHaveTextContent("Sim");
    expect(cells[3]).toHaveTextContent("Não");
    expect(cells[4]).toHaveTextContent("Setor público");
    expect(screen.getByRole("columnheader", { name: "Ações" })).toBeInTheDocument();
    expect(within(row).getByRole("button")).toBeInTheDocument();
  });

  it("WEB-22 hides the actions from a teacher", () => {
    signIn("teacher");
    render(<StudentIncomingDataTable studentIncomingData={records} />, { wrapper: TooltipProvider });

    expect(screen.queryByRole("columnheader", { name: "Ações" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each([
    ["academicCareer", "Academia"],
    ["employmentContract", "CLT"],
    ["independentContractor", "PJ"],
    ["publicSector", "Setor público"],
    ["undecided", "Indeciso"],
  ] as const)("WEB-22 labels the work expectation %s as %s", (workExpectation, label) => {
    render(<WorkExpectationTag workExpectation={workExpectation} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("WEB-21 deletes the record after confirmation and refreshes the list", async () => {
    const remove = vi.spyOn(StudentIncomingDataCSService, "delete").mockResolvedValue();
    render(<DeleteStudentIncomingDataDialog studentIncomingDataId="incoming-1" />, { wrapper: TooltipProvider });

    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sim, remover" }));

    await waitFor(() => expect(remove).toHaveBeenCalledWith("incoming-1"));
    expect(toastMock.success).toHaveBeenCalledWith("Registro de dados de aluno ingressante removido!");
    expect(routerMock.refresh).toHaveBeenCalled();
  });

  it("WEB-20 shows the mapped message when the record no longer exists", async () => {
    vi.spyOn(StudentIncomingDataCSService, "delete").mockRejectedValue(apiError(404));
    render(<DeleteStudentIncomingDataDialog studentIncomingDataId="incoming-1" />, { wrapper: TooltipProvider });

    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Sim, remover" }));

    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Não foi possível encontrar o registro informado!")
    );
    expect(routerMock.refresh).not.toHaveBeenCalled();
  });
});

describe("student incoming invitation dialog", () => {
  it("WEB-22 invites a student who has not answered the survey yet", async () => {
    vi.spyOn(StudentIncomingDataCSService, "checkIncomingStudentResponded").mockResolvedValue({
      wasAnswered: false,
    } as never);
    render(<StudentIncomingDialog />);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Bem-vindo(a), Maria Souza!")).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Preencher agora" })).toHaveAttribute(
      "href",
      "/studentIncomingData/register"
    );
  });

  it.each([
    ["has already answered", () => Promise.resolve({ wasAnswered: true })],
    ["cannot be checked", () => Promise.reject(apiError(500))],
  ])("WEB-22 does not invite a student whose answer %s", async (_case, check) => {
    const spy = vi
      .spyOn(StudentIncomingDataCSService, "checkIncomingStudentResponded")
      .mockImplementation(check as never);
    render(<StudentIncomingDialog />);

    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
