import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CourseAssistantAnswer } from "@repo/shared/responses/courseAssistant.response";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { apiClient } from "@unidash/lib/apiClient";
import { HttpStatus } from "@unidash/lib/baseApiClient";
import { useCourseStore } from "@unidash/store/course.store";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AssistantPage from "./page";

const NOTICE =
  "Inferência automática com base nos dados do sistema. Não é avaliação oficial do INEP.";

const ANSWER: CourseAssistantAnswer = {
  status: "answered",
  topic: { id: "nde_colegiado", label: "NDE e colegiado", indicator: "2.1 e 2.12" },
  text: "Com base nos dados do sistema, podemos inferir que o NDE se reúne.",
  facts: [
    { id: "nde_2024", text: "Em 2024 houve 7 reuniões do NDE", period: "2024" },
    { id: "council_2024", text: "Em 2024 houve 0 reuniões do conselho de curso", period: "2024" },
  ],
  citedFactIds: ["nde_2024"],
  requirements: [
    { text: "atuação do NDE", status: "evidence", factIds: ["nde_2024"] },
    { text: "colegiado institucionalizado", status: "noEvidence", factIds: ["council_2024"] },
    { text: "titulação do NDE", status: "noData", factIds: [] },
  ],
  limitations: ["O registro de uma reunião não mostra a pauta."],
  availableTopics: [],
  notice: NOTICE,
};

const field = () => screen.getByRole("textbox", { name: "Sua pergunta" });
const sendButton = () => screen.getByRole("button", { name: "Perguntar" });
const apiError = (status: number) =>
  new ApiResponseError("message", "error", status as HttpStatus, "/course-assistant");

function mockAnswer(answer: Partial<CourseAssistantAnswer> = {}) {
  return vi.spyOn(apiClient, "post").mockResolvedValue({ ...ANSWER, ...answer });
}

async function ask(question = "O NDE se reúne?") {
  await userEvent.type(field(), question);
  await userEvent.click(sendButton());
}

beforeEach(() => {
  resetStores();
  vi.restoreAllMocks();
  signIn("student", { activeCourse: makeCourse({ id: "course-1" }) });
});

describe("assistant page", () => {
  it("ASST-01 sends the question about the active course and shows the answer with its facts", async () => {
    const post = mockAnswer();
    render(<AssistantPage />);

    await ask();

    const answer = within(await screen.findByRole("article", { name: "O NDE se reúne?" }));
    expect(post).toHaveBeenCalledWith("/course-assistant/course-1/questions", {
      question: "O NDE se reúne?",
    });
    expect(answer.getByText(ANSWER.text!)).toBeInTheDocument();
    expect(answer.getByText("NDE e colegiado · INEP 2.1 e 2.12")).toBeInTheDocument();
    expect(answer.getByText("(período: 2024)", { selector: "section span" })).toBeInTheDocument();
    expect(answer.getByText(ANSWER.limitations[0])).toBeInTheDocument();
    expect(field()).toHaveValue("");
  });

  it("ASST-07 shows the notice beside every kind of answer", async () => {
    mockAnswer({ status: "unknownTopic", topic: null, facts: [], requirements: [], limitations: [] });
    render(<AssistantPage />);

    await ask();

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
  });

  it("ASST-18 shows the status of each requirement with its facts", async () => {
    mockAnswer();
    render(<AssistantPage />);

    await ask();
    await screen.findByRole("article");

    const requirement = (name: string) => screen.getByText(name).closest("li");
    expect(requirement("atuação do NDE")).toHaveTextContent(
      "há indícioEm 2024 houve 7 reuniões do NDE"
    );
    expect(requirement("colegiado institucionalizado")).toHaveTextContent(
      "há dados, sem indícioEm 2024 houve 0 reuniões do conselho de curso"
    );
    expect(requirement("titulação do NDE")).toHaveTextContent("sem dados no sistema");
  });

  it("ASST-19 leaves in sight the facts the model did not cite, such as the grade", async () => {
    const grade = "A produção registrada alcança pelo menos o conceito 5 no indicador 2.16";
    mockAnswer({
      facts: [...ANSWER.facts, { id: "conceito", text: grade, period: "2024 a 2026" }],
    });
    render(<AssistantPage />);

    await ask();

    expect(await screen.findByText(grade)).toBeVisible();
  });

  it("ASST-11 shows every fact when the answer comes without the model text", async () => {
    mockAnswer({ text: null, citedFactIds: [] });
    render(<AssistantPage />);

    await ask();

    const facts = within(
      (await screen.findByRole("heading", { name: "Fatos do sistema" })).parentElement!
    );
    expect(facts.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Em 2024 houve 7 reuniões do NDE (período: 2024)",
      "Em 2024 houve 0 reuniões do conselho de curso (período: 2024)",
    ]);
  });

  it("ASST-06 lists the available topics", async () => {
    mockAnswer({
      status: "unknownTopic",
      topic: null,
      text: "Não é possível chegar a uma conclusão com os dados do sistema.",
      facts: [],
      requirements: [],
      limitations: [],
      availableTopics: ["Estágio", "Vagas"],
    });
    render(<AssistantPage />);

    await ask("Os laboratórios são bons?");

    expect(await screen.findByText("Estágio")).toBeInTheDocument();
    expect(screen.getByText("Vagas")).toBeInTheDocument();
  });

  it("ASST-02 does not send a question shorter than 3 characters", async () => {
    const post = mockAnswer();
    render(<AssistantPage />);

    await ask("ab");

    expect(
      await screen.findByText("Escreva uma pergunta com pelo menos 3 caracteres")
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("ASST-15 shows the loading state and blocks sending until the answer arrives", async () => {
    let finish: (answer: CourseAssistantAnswer) => void = () => {};
    vi.spyOn(apiClient, "post").mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    render(<AssistantPage />);

    await ask();

    expect(await screen.findByRole("status")).toHaveTextContent("Analisando os dados do curso");
    expect(sendButton()).toBeDisabled();
    expect(screen.getByRole("button", { name: "O curso é concorrido?" })).toBeDisabled();

    await act(async () => finish(ANSWER));

    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(sendButton()).toBeEnabled();
  });

  it("ASST-17 sends a suggested question on click and shows its answer", async () => {
    const post = mockAnswer();
    render(<AssistantPage />);

    await userEvent.click(screen.getByRole("button", { name: "O curso é concorrido?" }));

    expect(
      await screen.findByRole("article", { name: "O curso é concorrido?" })
    ).toHaveTextContent(ANSWER.text!);
    expect(post).toHaveBeenCalledWith("/course-assistant/course-1/questions", {
      question: "O curso é concorrido?",
    });
  });

  it.each([
    ["ASST-24", 429, "Muitas perguntas. Aguarde um minuto e tente novamente."],
    ["ASST-25", 503, "O assistente está indisponível no momento. Tente novamente em instantes."],
  ])("%s explains the status %s and keeps the question", async (_, status, message) => {
    vi.spyOn(apiClient, "post").mockRejectedValue(apiError(status));
    render(<AssistantPage />);

    await ask("O NDE se reúne?");

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(field()).toHaveValue("O NDE se reúne?");
    expect(sendButton()).toBeEnabled();
  });

  it("ASST-26 asks for a course and blocks sending while none is selected", async () => {
    signIn("student");
    act(() => useCourseStore.getState().clearActiveCourse());
    render(<AssistantPage />);

    expect(
      screen.getByText("Selecione um curso na barra acima para perguntar.")
    ).toBeInTheDocument();
    expect(sendButton()).toBeDisabled();
    expect(screen.getByRole("button", { name: "O curso é concorrido?" })).toBeDisabled();
  });

  it("ASST-01 drops the answers of the previous course when the course changes", async () => {
    mockAnswer();
    render(<AssistantPage />);
    await ask();
    await screen.findByRole("article");

    act(() => useCourseStore.getState().setActiveCourse(makeCourse({ id: "course-2" })));

    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
