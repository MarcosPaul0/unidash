import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { resetStores, signIn } from "@unidash/test/session";
import { TooltipProvider } from "@unidash/components/Tooltip";
import { Tabs } from "@unidash/components/Tabs";
import { StudentIncomingDataCSService } from "@unidash/services/studentIncomingData/studentIncomingData.cs.service";
import { ChartCard } from "./dashboard/_components/ChartCard";
import { ChartSelect } from "./dashboard/_components/ChartSelect";
import { ChartTabsList } from "./dashboard/_components/ChartTabsList";
import { DashboardDialogs } from "./dashboard/_components/DashboardDialogs";
import { IndicatorCard } from "./dashboard/_components/IndicatorCard";
import { Topic } from "./dashboard/_components/Topic";
import { WelcomeDialog } from "./dashboard/_components/WelcomeDialog";
import { EmptyIndicatorsCard } from "./dashboard/_components/EmptyIndicatorsCard";
import { StudentsActiveIndicator } from "./dashboard/_indicators/course/StudentsActiveIndicator";
import { DropoutRateIndicator } from "./dashboard/_indicators/course/DropoutRateIndicator";
import { SuccessRateIndicator } from "./dashboard/_indicators/course/SuccessRateIndicator";
import { OccupancyRateIndicator } from "./dashboard/_indicators/course/OccupancyRateIndicator";
import { ApplicantsToSeatRatioIndicator } from "./dashboard/_indicators/course/ApplicantsToSeatRatioIndicator";
import { ComplementaryActivitiesTotalIndicator } from "./dashboard/_indicators/complementaryActivities/ComplementaryActivitiesTotalIndicator";
import { LessRecurrentComplementaryActivityIndicator } from "./dashboard/_indicators/complementaryActivities/LessRecurrentComplementaryActivityIndicator";
import { MostRecurrentComplementaryActivityIndicator } from "./dashboard/_indicators/complementaryActivities/MostRecurrentComplementaryActivityIndicator";
import { ExtensionActivitiesTotalIndicator } from "./dashboard/_indicators/extensionActivities/ExtensionActivitiesTotalIndicator";
import { LessRecurrentExtensionActivityIndicator } from "./dashboard/_indicators/extensionActivities/LessRecurrentExtensionActivityIndicator";
import { MostRecurrentExtensionActivityIndicator } from "./dashboard/_indicators/extensionActivities/MostRecurrentExtensionActivityIndicator";

const renderWithTooltip = (ui: React.ReactElement) => render(ui, { wrapper: TooltipProvider });

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

beforeEach(() => {
  resetStores();
  vi.restoreAllMocks();
  vi.stubGlobal("localStorage", memoryStorage());
});

describe("dashboard cards", () => {
  it("WEB-22 shows the chart card's title, description, complement and content", () => {
    render(
      <ChartCard title="Ingressantes" description="Por ano" complement={<span>filtro</span>}>
        <p>gráfico</p>
      </ChartCard>
    );

    expect(screen.getByText("Ingressantes")).toBeInTheDocument();
    expect(screen.getByText("Por ano")).toBeInTheDocument();
    expect(screen.getByText("filtro")).toBeInTheDocument();
    expect(screen.getByText("gráfico")).toBeInTheDocument();
  });

  it("WEB-22 shows the indicator's title, value, observation and tooltip", async () => {
    renderWithTooltip(
      <IndicatorCard
        icon={<span />}
        title="Taxa de sucesso"
        value="80%"
        observation="maior que antes"
        situation="increase"
        tooltip="Explica o cálculo"
      />
    );

    expect(screen.getByText("Taxa de sucesso")).toBeInTheDocument();
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("maior que antes")).toBeInTheDocument();
    await userEvent.hover(screen.getByText("Taxa de sucesso").parentElement!.querySelector("button")!);
    expect((await screen.findAllByText("Explica o cálculo")).length).toBeGreaterThan(0);
  });

  it("WEB-22 shows the indicator without tooltip or observation when none is given", () => {
    render(<IndicatorCard icon={<span />} title="Total" value={3} />);

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("WEB-22 shows the topic title and the empty-indicators message", () => {
    render(
      <>
        <Topic title="Curso" />
        <EmptyIndicatorsCard />
      </>
    );

    expect(screen.getByText("Curso")).toBeInTheDocument();
    expect(screen.getByText("Não possui dados")).toBeInTheDocument();
  });

  it("WEB-24 lists every chart category tab", () => {
    render(
      <Tabs defaultValue="course">
        <ChartTabsList />
      </Tabs>
    );

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Curso",
      "Coordenação",
      "Ingressos",
      "TCC",
      "Atividades",
      "Estágios",
      "Produções",
    ]);
  });
});

describe("chart select", () => {
  const options = [
    { label: "2023", value: "2023" },
    { label: "2024", value: "2024" },
  ];

  it("WEB-24 calls onChange with the option the user picks", async () => {
    const onChange = vi.fn();
    render(<ChartSelect options={options} value="2023" onChange={onChange} />);

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "2024" }));

    expect(onChange).toHaveBeenCalledWith("2024");
  });

  it("WEB-24 is disabled when there is a single option", () => {
    render(<ChartSelect options={options.slice(0, 1)} value="2023" onChange={vi.fn()} />);

    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});

describe("dashboard dialogs", () => {
  it("WEB-24 welcomes the user only on the first visit", async () => {
    signIn("admin");
    const { unmount } = render(<WelcomeDialog />);

    expect(await screen.findByText("Bem-vindo(a), Maria Souza! 👋")).toBeInTheDocument();
    unmount();

    render(<WelcomeDialog />);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("WEB-24 checks the incoming survey only for a student", async () => {
    localStorage.setItem("unidash:welcome", "true");
    const check = vi
      .spyOn(StudentIncomingDataCSService, "checkIncomingStudentResponded")
      .mockResolvedValue({ wasAnswered: false } as never);

    signIn("teacher");
    const { unmount } = render(<DashboardDialogs />);
    await waitFor(() => expect(check).not.toHaveBeenCalled());
    unmount();

    signIn("student");
    render(<DashboardDialogs />);
    expect(await screen.findByRole("link", { name: "Preencher agora" })).toBeInTheDocument();
    expect(check).toHaveBeenCalledTimes(1);
  });
});

describe("course indicators", () => {
  it("WEB-22 shows the active students and how they changed from the previous year", () => {
    render(<StudentsActiveIndicator currentStudentsActive={150} previousStudentsActive={100} />);

    expect(screen.getByText("Alunos ativos em 2025")).toBeInTheDocument();
    expect(screen.getByText("150")).toBeInTheDocument();
    expect(screen.getByText(/mais alunos ativos em relação ao ano de 2024/)).toBeInTheDocument();
  });

  it("WEB-22 shows that there is no data when the active students are missing", () => {
    render(<StudentsActiveIndicator currentStudentsActive={undefined as never} />);

    expect(screen.getByText("não há dados cadastrados")).toBeInTheDocument();
  });

  it.each([
    ["Taxa de evasão em 2024", DropoutRateIndicator, { currentDropoutRate: 0.3, previousDropoutRate: 0.2 }, "30%", /maior em relação ao ano anterior/],
    ["Taxa de sucesso em 2024", SuccessRateIndicator, { currentSuccessRate: 0.5, previousSuccessRate: 0.6 }, "50%", /menor em relação ao ano anterior/],
    ["Taxa de ocupação em 2024", OccupancyRateIndicator, { currentOccupancyRate: 0.9, previousOccupancyRate: 0.9 }, "90%", /permaneceu o mesmo em relação ao ano anterior/],
    ["Candidato vaga em 2024", ApplicantsToSeatRatioIndicator, { currentApplicantsToSeatRatio: 4.5, previousApplicantsToSeatRatio: 3 }, "4,5", /maior em relação ao ano anterior/],
  ] as const)("WEB-22 shows %s with its value and comparison", (title, Indicator, props, value, observation) => {
    const Component = Indicator as unknown as React.ComponentType<Record<string, unknown>>;
    renderWithTooltip(<Component currentYear={2024} {...props} />);

    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText(value)).toBeInTheDocument();
    expect(screen.getByText(observation)).toBeInTheDocument();
  });

  it.each([
    [DropoutRateIndicator],
    [SuccessRateIndicator],
    [OccupancyRateIndicator],
    [ApplicantsToSeatRatioIndicator],
  ])("WEB-22 shows -- when the rate is missing", (Indicator) => {
    const Component = Indicator as unknown as React.ComponentType<Record<string, unknown>>;
    renderWithTooltip(<Component currentYear={2024} />);

    expect(screen.getByText("--")).toBeInTheDocument();
  });
});

describe("activities indicators", () => {
  it.each([
    [ComplementaryActivitiesTotalIndicator, "Total de atividades em 2025"],
    [ExtensionActivitiesTotalIndicator, "Total de atividades em 2025"],
    [LessRecurrentComplementaryActivityIndicator, "Atividade menos recorrente"],
    [MostRecurrentComplementaryActivityIndicator, "Atividade mais recorrente"],
    [LessRecurrentExtensionActivityIndicator, "Atividade menos recorrente"],
    [MostRecurrentExtensionActivityIndicator, "Atividade mais recorrente"],
  ])("WEB-22 shows the activity indicator titled %#", (Indicator, title) => {
    render(<Indicator />);

    expect(screen.getByText(title)).toBeInTheDocument();
  });
});
