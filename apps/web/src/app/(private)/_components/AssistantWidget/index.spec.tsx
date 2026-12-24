import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CourseAssistantAnswer,
  CourseAssistantEvent,
} from "@repo/shared/responses/courseAssistant.response";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@unidash/components/Dialog";
import { apiClient } from "@unidash/lib/apiClient";
import { HttpStatus } from "@unidash/lib/baseApiClient";
import { useAuthStore } from "@unidash/store/auth.store";
import { useCourseStore } from "@unidash/store/course.store";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AssistantWidget } from ".";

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

const WITH_SIGNAL = expect.objectContaining({ signal: expect.any(AbortSignal) });

const field = () => screen.getByRole("textbox", { name: "Sua pergunta" });
const sendButton = () => screen.getByRole("button", { name: "Perguntar" });
const apiError = (status: number) =>
  new ApiResponseError("message", "error", status as HttpStatus, "/course-assistant");

function mockAnswer(answer: Partial<CourseAssistantAnswer> = {}) {
  return vi
    .spyOn(apiClient, "postStream")
    .mockImplementation(async (_, __, { onEvent }) =>
      onEvent({ type: "answer", answer: { ...ANSWER, ...answer } })
    );
}

/** Uma resposta controlada pelo teste: envia eventos e encerra quando ele manda. */
function mockStream() {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  let onEvent: (event: CourseAssistantEvent) => void = () => {};
  let signal: AbortSignal | undefined;
  vi.spyOn(apiClient, "postStream").mockImplementation((_, __, options) => {
    onEvent = options.onEvent;
    signal = options.signal;
    signal?.addEventListener("abort", () => reject(signal!.reason));
    return promise;
  });

  return {
    isCancelled: () => signal?.aborted,
    send: (event: CourseAssistantEvent) => act(async () => onEvent(event)),
    end: () => act(async () => resolve()),
    fail: (error: Error) => act(async () => reject(error)),
  };
}

const FACTS_EVENT: CourseAssistantEvent = {
  type: "facts",
  answer: { ...ANSWER, text: null, citedFactIds: [] },
};

const widgetButton = () => screen.getByRole("button", { name: "Assistente do curso" });

async function openAssistant() {
  const view = render(<AssistantWidget />);
  await userEvent.click(widgetButton());
  return view;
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

describe("assistant widget", () => {
  it("ASST-01 sends the question about the active course and shows the answer with its facts", async () => {
    const post = mockAnswer();
    await openAssistant();

    await ask();

    const answer = within(await screen.findByRole("article", { name: "O NDE se reúne?" }));
    expect(post).toHaveBeenCalledWith("/course-assistant/course-1/questions", {
      question: "O NDE se reúne?",
    }, WITH_SIGNAL);
    expect(answer.getByText(ANSWER.text!)).toBeInTheDocument();
    expect(answer.getByText("NDE e colegiado · INEP 2.1 e 2.12")).toBeInTheDocument();
    expect(answer.getByText("(período: 2024)", { selector: "section span" })).toBeInTheDocument();
    expect(answer.getByText(ANSWER.limitations[0])).toBeInTheDocument();
    expect(field()).toHaveValue("");
  });

  it("ASST-07 shows the notice beside every kind of answer", async () => {
    mockAnswer({ status: "unknownTopic", topic: null, facts: [], requirements: [], limitations: [] });
    await openAssistant();

    await ask();

    expect(await screen.findByText(NOTICE)).toBeInTheDocument();
  });

  it("ASST-18 shows the status of each requirement with its facts", async () => {
    mockAnswer();
    await openAssistant();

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
    await openAssistant();

    await ask();

    expect(await screen.findByText(grade)).toBeVisible();
  });

  it("ASST-11 shows every fact when the answer comes without the model text", async () => {
    mockAnswer({ text: null, citedFactIds: [] });
    await openAssistant();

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
    await openAssistant();

    await ask("Os laboratórios são bons?");

    expect(await screen.findByText("Estágio")).toBeInTheDocument();
    expect(screen.getByText("Vagas")).toBeInTheDocument();
  });

  it("ASST-02 does not send a question shorter than 3 characters", async () => {
    const post = mockAnswer();
    await openAssistant();

    await ask("ab");

    expect(
      await screen.findByText("Escreva uma pergunta com pelo menos 3 caracteres")
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("ASST-15 shows the loading state and blocks sending until the answer arrives", async () => {
    const stream = mockStream();
    await openAssistant();

    await ask();

    expect(await screen.findByRole("status")).toHaveTextContent("Analisando os dados do curso");
    expect(sendButton()).toBeDisabled();
    expect(screen.queryByRole("button", { name: "O curso é concorrido?" })).not.toBeInTheDocument();

    await stream.send({ type: "answer", answer: ANSWER });
    await stream.end();

    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(sendButton()).toBeEnabled();
  });

  it("ASTR-05 shows the facts while the text is not ready", async () => {
    const stream = mockStream();
    await openAssistant();
    await ask();

    await stream.send(FACTS_EVENT);

    const answer = within(screen.getByRole("article", { name: "O NDE se reúne?" }));
    expect(answer.getByRole("heading", { name: "Fatos do sistema" })).toBeInTheDocument();
    expect(answer.getByText("Escrevendo a explicação…")).toBeInTheDocument();
    expect(answer.getByText(NOTICE)).toBeInTheDocument();
    expect(sendButton()).toBeDisabled();

    await stream.send({ type: "answer", answer: ANSWER });
    await stream.end();

    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(answer.getByText(ANSWER.text!)).toBeInTheDocument();
    expect(answer.getByRole("heading", { name: "Fatos citados" })).toBeInTheDocument();
    expect(sendButton()).toBeEnabled();
  });

  it("ASTR-13 shows the text growing over the facts and keeps sending disabled", async () => {
    const stream = mockStream();
    await openAssistant();
    await ask();
    await stream.send(FACTS_EVENT);

    for (const text of ["Com base nos dados, o", "Com base nos dados, o NDE se"]) {
      await stream.send({ type: "text", text });

      expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Fatos do sistema" })).toBeInTheDocument();
      expect(sendButton()).toBeDisabled();
    }

    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.queryByText("Escrevendo a explicação…")).not.toBeInTheDocument();
  });

  const NO_TEXT =
    "O texto explicativo não ficou disponível. Estes são os fatos calculados pelo sistema.";

  it.each([
    ["the answer ends without text", async (stream: ReturnType<typeof mockStream>) => {
      await stream.send({ type: "answer", answer: { ...ANSWER, text: null, citedFactIds: [] } });
      await stream.end();
    }],
    ["the connection drops", (stream: ReturnType<typeof mockStream>) => stream.fail(new TypeError("network error"))],
    ["the stream ends early", (stream: ReturnType<typeof mockStream>) => stream.end()],
  ])("ASTR-15 removes the partial text and keeps the facts when %s", async (_, finish) => {
    const stream = mockStream();
    await openAssistant();
    await ask();
    await stream.send(FACTS_EVENT);
    await stream.send({ type: "text", text: "Texto pela metade" });

    await finish(stream);

    const answer = within(screen.getByRole("article"));
    expect(answer.queryByText("Texto pela metade")).not.toBeInTheDocument();
    expect(answer.getByText(NO_TEXT)).toBeInTheDocument();
    expect(answer.getByText("Em 2024 houve 7 reuniões do NDE", { exact: false, selector: "section:first-of-type li" })).toBeInTheDocument();
    expect(sendButton()).toBeEnabled();
  });

  it("ASTR-14 cancels the question and drops what arrived when the course changes", async () => {
    const stream = mockStream();
    await openAssistant();
    await ask();
    await stream.send(FACTS_EVENT);

    await act(async () => useCourseStore.getState().setActiveCourse(makeCourse({ id: "course-2" })));

    expect(stream.isCancelled()).toBe(true);
    await stream.send({ type: "text", text: "Texto do curso anterior" });
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(sendButton()).toBeEnabled();
  });

  it("ASTR-14 cancels the question when the user leaves the private area", async () => {
    const stream = mockStream();
    const { unmount } = await openAssistant();
    await ask();
    expect(stream.isCancelled()).toBe(false);

    unmount();

    expect(stream.isCancelled()).toBe(true);
  });

  it("ASTR-16 announces the answer to screen readers once, when it is ready", async () => {
    const stream = mockStream();
    const { container } = await openAssistant();
    const announced = () =>
      [...container.querySelectorAll("[aria-live]")].map((region) => region.textContent);
    await ask();

    await stream.send(FACTS_EVENT);
    await stream.send({ type: "text", text: "Com base nos dados" });
    expect(announced()).toEqual([""]);

    await stream.send({ type: "answer", answer: ANSWER });
    await stream.end();
    expect(announced()).toEqual([`Resposta pronta. ${ANSWER.text}`]);
  });

  it("ASST-17 sends a suggested question on click and shows its answer", async () => {
    const post = mockAnswer();
    await openAssistant();

    await userEvent.click(screen.getByRole("button", { name: "O curso é concorrido?" }));

    expect(
      await screen.findByRole("article", { name: "O curso é concorrido?" })
    ).toHaveTextContent(ANSWER.text!);
    expect(post).toHaveBeenCalledWith("/course-assistant/course-1/questions", {
      question: "O curso é concorrido?",
    }, WITH_SIGNAL);
  });

  it.each([
    ["ASST-24", 429, "Muitas perguntas. Aguarde um minuto e tente novamente."],
    ["ASST-25", 503, "O assistente está indisponível no momento. Tente novamente em instantes."],
  ])("%s explains the status %s and keeps the question", async (_, status, message) => {
    vi.spyOn(apiClient, "postStream").mockRejectedValue(apiError(status));
    await openAssistant();

    await ask("O NDE se reúne?");

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(field()).toHaveValue("O NDE se reúne?");
    expect(sendButton()).toBeEnabled();
  });

  it("ASST-26 asks for a course and blocks sending while none is selected", async () => {
    signIn("student");
    act(() => useCourseStore.getState().clearActiveCourse());
    await openAssistant();

    expect(
      screen.getByText("Selecione um curso na barra acima para perguntar.")
    ).toBeInTheDocument();
    expect(sendButton()).toBeDisabled();
    expect(screen.getByRole("button", { name: "O curso é concorrido?" })).toBeDisabled();
  });

  it("ASST-01 drops the answers of the previous course when the course changes", async () => {
    mockAnswer();
    await openAssistant();
    await ask();
    await screen.findByRole("article");

    act(() => useCourseStore.getState().setActiveCourse(makeCourse({ id: "course-2" })));

    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  const chat = () => screen.queryByRole("dialog", { name: "Assistente do curso" });

  it.each(["admin", "teacher", "student"] as const)(
    "ASWG-01 shows the button, with the chat closed, to a logged %s",
    (role) => {
      signIn(role);
      render(<AssistantWidget />);

      expect(widgetButton()).toBeInTheDocument();
      expect(chat()).not.toBeInTheDocument();
    }
  );

  it("ASWG-02 shows nothing without a session", () => {
    resetStores();
    const { container } = render(<AssistantWidget />);

    expect(container).toBeEmptyDOMElement();
  });

  it("ASWG-03 opens the chat with the focus on the question", async () => {
    await openAssistant();

    expect(chat()).toBeInTheDocument();
    expect(field()).toHaveFocus();
  });

  it.each([
    ["the button", () => userEvent.click(widgetButton())],
    ["the X", () => userEvent.click(screen.getByRole("button", { name: "Fechar assistente" }))],
    ["Esc", () => userEvent.keyboard("{Escape}")],
  ])("ASWG-04 closes with %s and gives the focus back to the button", async (_, close) => {
    await openAssistant();

    await close();

    await waitFor(() => expect(chat()).not.toBeInTheDocument());
    expect(widgetButton()).toHaveFocus();
  });

  it("ASWG-05 stays open while the user works on the screen behind it", async () => {
    const onClick = vi.fn();
    render(<button onClick={onClick}>Próxima página</button>);
    await openAssistant();
    const outside = screen.getByRole("button", { name: "Próxima página" });

    await userEvent.click(outside);

    expect(onClick).toHaveBeenCalledOnce();
    expect(outside).toHaveFocus();
    expect(chat()).toBeInTheDocument();
  });

  it("ASWG-09 stays behind a system dialog, which takes Esc and the clicks for itself", async () => {
    render(
      <Dialog>
        <DialogTrigger>Excluir</DialogTrigger>
        <DialogContent>
          <DialogTitle>Excluir docente</DialogTitle>
          <DialogDescription>Não pode ser desfeito</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    await openAssistant();
    const button = widgetButton();
    const popover = chat()!;
    await userEvent.click(screen.getByRole("button", { name: "Excluir" }));

    const dialog = await screen.findByRole("dialog", { name: "Excluir docente" });
    const layer = (element: Element) => Number(/(?:^|\s)z-(\d+)/.exec(element.className)![1]);
    expect(layer(button)).toBeLessThan(layer(dialog));
    expect(layer(popover)).toBeLessThan(layer(dialog));
    expect(popover).toHaveStyle({ pointerEvents: "none" });

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(chat()).toBeInTheDocument();
  });

  it("ASWG-10 keeps answers and the typed question when the chat is closed", async () => {
    mockAnswer();
    await openAssistant();
    await ask();
    await screen.findByText(ANSWER.text!);
    await userEvent.type(field(), "E o colegiado");

    await userEvent.keyboard("{Escape}");
    await userEvent.click(widgetButton());

    expect(screen.getByRole("article", { name: "O NDE se reúne?" })).toHaveTextContent(ANSWER.text!);
    expect(field()).toHaveValue("E o colegiado");
  });

  it("ASWG-10 goes on receiving the answer while the chat is closed", async () => {
    const stream = mockStream();
    await openAssistant();
    await ask();
    await userEvent.click(screen.getByRole("button", { name: "Fechar assistente" }));

    expect(stream.isCancelled()).toBe(false);
    await stream.send(FACTS_EVENT);
    await stream.send({ type: "answer", answer: ANSWER });
    await stream.end();
    await userEvent.click(widgetButton());

    expect(screen.getByRole("article")).toHaveTextContent(ANSWER.text!);
    expect(field()).toHaveValue("");
  });

  it("ASWG-11 cancels the question and forgets the conversation when the user signs out", async () => {
    mockAnswer();
    await openAssistant();
    await ask();
    await screen.findByText(ANSWER.text!);
    const stream = mockStream();
    await ask("E o colegiado?");

    act(() => useAuthStore.getState().clearSession());
    expect(stream.isCancelled()).toBe(true);
    expect(screen.queryByRole("article")).not.toBeInTheDocument();

    act(() => signIn("teacher", { activeCourse: makeCourse({ id: "course-1" }) }));
    await userEvent.click(widgetButton());
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(field()).toHaveValue("");
  });

  it("ASWG-11 starts over, with the chat still open, when the course changes", async () => {
    mockAnswer();
    await openAssistant();
    await ask();
    await userEvent.type(field(), "E o colegiado");

    act(() => useCourseStore.getState().setActiveCourse(makeCourse({ id: "course-2" })));

    expect(chat()).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(field()).toHaveValue("");
  });

  it("ASWG-11 keeps sending blocked by the new course's question when the old one ends late", async () => {
    const old = Promise.withResolvers<void>();
    vi.spyOn(apiClient, "postStream").mockReturnValue(old.promise);
    await openAssistant();
    await ask();
    act(() => useCourseStore.getState().setActiveCourse(makeCourse({ id: "course-2" })));
    expect(sendButton()).toBeEnabled();
    const stream = mockStream();
    await ask("E o colegiado?");

    await act(async () => old.reject(new Error("late")));

    expect(sendButton()).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await stream.send({ type: "answer", answer: ANSWER });
    await stream.end();
    expect(sendButton()).toBeEnabled();
  });

  it("ASWG-12 lists the questions in order, above the field", async () => {
    mockAnswer();
    await openAssistant();
    await ask("Primeira pergunta?");
    await ask("Segunda pergunta?");

    const articles = screen.getAllByRole("article");
    expect(articles.map((article) => article.getAttribute("aria-label"))).toEqual([
      "Primeira pergunta?",
      "Segunda pergunta?",
    ]);
    expect(
      articles[1].compareDocumentPosition(field()) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(articles[1].parentElement).not.toContainElement(field());
  });

  it("ASWG-13 shows the question at once, loading, and scrolls to it", async () => {
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(321);
    mockStream();
    await openAssistant();

    await ask();

    const question = screen.getByRole("article", { name: "O NDE se reúne?" });
    expect(within(question).getByRole("status")).toHaveTextContent("Analisando os dados do curso");
    expect(question.parentElement!.scrollTop).toBe(321);
  });

  it("ASWG-14 offers the suggestions only until the first question", async () => {
    mockAnswer();
    await openAssistant();
    const suggestions = () => screen.queryByRole("region", { name: "Sugestões de perguntas" });
    expect(suggestions()).toBeInTheDocument();

    await ask();

    expect(suggestions()).not.toBeInTheDocument();
  });

  it.each([429, 503])(
    "ASWG-18 takes a question refused with %s out of the conversation and keeps the others",
    async (status) => {
      mockAnswer();
      await openAssistant();
      await ask("Primeira pergunta?");
      vi.spyOn(apiClient, "postStream").mockRejectedValue(apiError(status));

      await ask("Segunda pergunta?");

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(screen.getByRole("article")).toHaveAccessibleName("Primeira pergunta?");
      expect(field()).toHaveValue("Segunda pergunta?");
    }
  );

  // O jsdom não calcula tamanhos; a medida real é conferida no navegador.
  it("ASWG-08 takes the available width and height on small screens", async () => {
    await openAssistant();

    expect(chat()).toHaveClass(
      "max-md:w-[calc(100vw-2rem)]",
      "max-md:h-(--radix-popover-content-available-height)"
    );
  });

  const COUNCIL_FACT = /^Em 2024 houve 0 reuniões do conselho de curso/;
  const GRADE = "A produção registrada alcança pelo menos o conceito 5 no indicador 2.16";
  const GRADE_FACT = { id: "conceito", text: GRADE, period: "2024 a 2026" };

  it("ASWG-15 leaves in sight the text, the cited facts and the notice, and the rest one click away", async () => {
    mockAnswer();
    await openAssistant();
    await ask();

    expect(await screen.findByText(ANSWER.text!)).toBeVisible();
    expect(
      screen.getByText("Em 2024 houve 7 reuniões do NDE", { selector: "section li" })
    ).toBeVisible();
    expect(screen.getByText(NOTICE)).toBeVisible();

    for (const [title, content] of [
      ["O que o critério do INEP pede", "titulação do NDE"],
      ["Limitações", ANSWER.limitations[0]],
      ["Outros fatos do tema (1)", COUNCIL_FACT],
    ] as const) {
      const part = screen.getByText(title).closest("details")!;
      const hidden = within(part).getByText(content);
      expect(hidden).not.toBeVisible();

      await userEvent.click(screen.getByText(title));

      expect(hidden).toBeVisible();
    }
  });

  it("ASWG-16 shows the grade the text did not cite, outside the collapsed facts", async () => {
    mockAnswer({ facts: [...ANSWER.facts, GRADE_FACT] });
    await openAssistant();
    await ask();

    expect(await screen.findByText(GRADE)).toBeVisible();
    expect(screen.getByText("Outros fatos do tema (1)")).toBeInTheDocument();
  });

  it("ASWG-16 shows the grade once when the text cites it", async () => {
    mockAnswer({ facts: [...ANSWER.facts, GRADE_FACT], citedFactIds: ["conceito"] });
    await openAssistant();
    await ask();

    expect(await screen.findByText(GRADE)).toBeVisible();
    expect(screen.queryByText("Conceito calculado")).not.toBeInTheDocument();
  });

  it.each([
    ["has no text", { text: null, citedFactIds: [] }],
    ["reaches no conclusion", { status: "inconclusive", citedFactIds: [] }],
  ] as const)("ASWG-17 collapses nothing when the answer %s", async (_, answer) => {
    mockAnswer({ ...answer, citedFactIds: [], availableTopics: ["Estágio"] });
    await openAssistant();
    await ask();

    const article = within(await screen.findByRole("article"));
    expect(article.getByText(COUNCIL_FACT, { selector: "section > ul > li" })).toBeVisible();
    expect(article.getByText(ANSWER.limitations[0])).toBeVisible();
    expect(article.getByText("Estágio")).toBeVisible();
    expect(article.queryByRole("group")).not.toBeInTheDocument();
  });
});
