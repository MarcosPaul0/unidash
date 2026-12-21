import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TooltipProvider } from "@unidash/components/Tooltip";
import { IndicatorsCards } from ".";

const RATES = { successRate: 0.5, applicantsToSeatRatio: 5, occupancyRate: 0.9 };

function dropoutCard(year: string) {
  return screen.getByText(`Taxa de evasão em ${year}`).closest('[data-slot="card"]')!;
}

describe("IndicatorsCards", () => {
  it("FIX-03 shows the current dropout rate without comparison when the previous year has none", () => {
    render(
      <IndicatorsCards
        complements={{
          "2023": { ...RATES, dropoutRate: null },
          "2024": { ...RATES, dropoutRate: 0.14 },
        }}
      />,
      { wrapper: TooltipProvider }
    );

    expect(dropoutCard("2024")).toHaveTextContent("14%");
    expect(dropoutCard("2024")).not.toHaveTextContent("em relação ao ano anterior");
  });

  it("FIX-03 keeps the comparison when both years have a dropout rate", () => {
    render(
      <IndicatorsCards
        complements={{
          "2023": { ...RATES, dropoutRate: 0.2 },
          "2024": { ...RATES, dropoutRate: 0.14 },
        }}
      />,
      { wrapper: TooltipProvider }
    );

    expect(dropoutCard("2024")).toHaveTextContent("menor em relação ao ano anterior");
  });
});
