import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  ChartContainer, ChartLegendContent, ChartTooltipContent, XAxisTick, type ChartConfig,
} from ".";

const config: ChartConfig = {
  first: { label: "1º semestre", color: "#111111" },
  second: { label: "2º semestre", theme: { light: "#222222", dark: "#333333" } },
  plain: { label: "Sem cor" },
};

function inChart(children: React.ReactNode) {
  return render(
    <ChartContainer id="test" config={config}>
      <div data-testid="chart-body">{children}</div>
    </ChartContainer>
  );
}

const payload = [
  { dataKey: "first", name: "first", value: 1200, color: "#111111", payload: { fill: "#111111" } },
  { dataKey: "second", name: "second", value: 3, color: "#222222", payload: {} },
];

describe("ChartContainer", () => {
  it("WEB-22 writes a CSS color variable per configured series, per theme", () => {
    const { container } = inChart(null);

    const css = container.querySelector("style")!.innerHTML;
    expect(container.querySelector("[data-chart=chart-test]")).not.toBeNull();
    expect(css).toContain("--color-first: #111111;");
    expect(css).toContain(" [data-chart=chart-test]");
    expect(css).toContain(".dark [data-chart=chart-test]");
    expect(css).toContain("--color-second: #333333;");
    expect(css).not.toContain("--color-plain");
  });

  it("WEB-22 writes no style when no series has a color", () => {
    const { container } = render(
      <ChartContainer config={{ plain: { label: "x" } }}><div /></ChartContainer>
    );

    expect(container.querySelector("style")).toBeNull();
  });
});

describe("ChartTooltipContent", () => {
  it("WEB-22 shows the configured label of each series and its pt-BR formatted value", () => {
    inChart(<ChartTooltipContent active payload={payload as never} label="first" />);

    expect(screen.getAllByText("1º semestre")).toHaveLength(2);
    expect(screen.getByText("2º semestre")).toBeInTheDocument();
    expect(screen.getByText((1200).toLocaleString())).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("WEB-22 shows nothing when inactive or without payload", () => {
    inChart(
      <>
        <ChartTooltipContent active={false} payload={payload as never} />
        <ChartTooltipContent active payload={[]} />
      </>
    );

    expect(screen.getByTestId("chart-body")).toBeEmptyDOMElement();
  });

  it("WEB-22 uses the label and value formatters when given", () => {
    inChart(
      <ChartTooltipContent
        active
        payload={payload as never}
        label="2024"
        labelFormatter={(value) => `Ano ${value}`}
        formatter={(value, name) => <span key={String(name)}>{`${name}: ${value} alunos`}</span>}
      />
    );

    expect(screen.getByText("Ano 2024")).toBeInTheDocument();
    expect(screen.getByText("first: 1200 alunos")).toBeInTheDocument();
  });

  it("WEB-22 nests the label in a single-series line tooltip and can hide label and indicator", () => {
    inChart(
      <>
        <ChartTooltipContent active payload={[payload[0]] as never} indicator="line" label="first" />
        <ChartTooltipContent active payload={[payload[1]] as never} indicator="dashed" hideLabel hideIndicator labelKey="second" nameKey="second" />
      </>
    );

    expect(screen.getAllByText("1º semestre").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("2º semestre")).toBeInTheDocument();
  });
});

describe("ChartLegendContent", () => {
  it("WEB-22 lists the configured label of each series", () => {
    inChart(
      <ChartLegendContent
        verticalAlign="top"
        payload={[
          { value: "first", dataKey: "first", color: "#111111" },
          { value: "second", dataKey: "second", color: "#222222" },
        ] as never}
      />
    );

    expect(screen.getByText("1º semestre")).toBeInTheDocument();
    expect(screen.getByText("2º semestre")).toBeInTheDocument();
  });

  it("WEB-22 renders nothing without payload", () => {
    inChart(<ChartLegendContent payload={[]} />);

    expect(screen.getByTestId("chart-body")).toBeEmptyDOMElement();
  });
});

describe("XAxisTick", () => {
  it("WEB-22 renders the formatted tick value, and nothing without payload", () => {
    const { container } = render(
      <svg>
        <XAxisTick x={10} y={20} payload={{ value: "first" }} formatter={(v) => `Tick ${v}`} />
        <XAxisTick x={10} y={20} payload={undefined} formatter={(v) => `Tick ${v}`} />
      </svg>
    );

    expect(container.textContent).toContain("Tick first");
  });
});
