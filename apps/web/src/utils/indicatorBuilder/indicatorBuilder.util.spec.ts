import { describe, expect, it } from "vitest";
import { IndicatorBuilder } from "./indicatorBuilder.util";

const observations = {
  increase: "maior que o ano anterior",
  indifferent: "igual ao ano anterior",
  regress: "menor que o ano anterior",
  onlyCurrent: "sem ano anterior",
  none: "não há dados cadastrados",
};

describe("IndicatorBuilder.buildPercentageFromValues", () => {
  const build = (currentValue?: number, previousValue?: number) =>
    IndicatorBuilder.buildPercentageFromValues({ currentValue, previousValue, observations });

  it("WEB-12 reports none when there is no current value", () => {
    expect(build(undefined, 10)).toEqual({ situation: "none", observation: "não há dados cadastrados" });
  });

  it("WEB-12 reports onlyCurrent when there is no previous value", () => {
    expect(build(10, undefined)).toEqual({ situation: "onlyCurrent", observation: "sem ano anterior" });
  });

  it("WEB-12 reports indifferent when both values are equal", () => {
    expect(build(10, 10)).toEqual({ situation: "indifferent", observation: "igual ao ano anterior" });
  });

  it("WEB-12 reports the increase as a pt-BR percentage of the previous value", () => {
    expect(build(125, 100)).toEqual({ situation: "increase", observation: "25% maior que o ano anterior" });
  });

  it("WEB-12 reports the regress as a pt-BR percentage of the previous value", () => {
    expect(build(50, 200)).toEqual({ situation: "regress", observation: "75% menor que o ano anterior" });
  });
});

describe("IndicatorBuilder.buildPercentageFromPercentages", () => {
  const build = (currentValue?: number, previousValue?: number) =>
    IndicatorBuilder.buildPercentageFromPercentages({ currentValue, previousValue, observations });

  it("WEB-12 reports onlyCurrent when the current or the previous rate is missing", () => {
    expect(build(undefined, 10)).toEqual({ situation: "onlyCurrent", observation: "sem ano anterior" });
    expect(build(10, undefined)).toEqual({ situation: "onlyCurrent", observation: "sem ano anterior" });
  });

  it("WEB-12 reports indifferent when both rates are equal", () => {
    expect(build(12.5, 12.5)).toEqual({ situation: "indifferent", observation: "igual ao ano anterior" });
  });

  it("WEB-12 reports the difference in percentage points with two decimals", () => {
    expect(build(15.25, 10)).toEqual({ situation: "increase", observation: "5.25% maior que o ano anterior" });
    expect(build(10, 15.5)).toEqual({ situation: "regress", observation: "5.50% menor que o ano anterior" });
  });
});

describe("IndicatorBuilder.buildCourseComplementsIndicators", () => {
  const complements = {
    "2024": { applicantsToSeatRatio: 3.2, dropoutRate: 0.1, occupancyRate: 0.9, successRate: 0.7 },
  };

  it("WEB-12 returns the complements of the requested year", () => {
    expect(IndicatorBuilder.buildCourseComplementsIndicators("2024", complements as never)).toEqual(complements["2024"]);
  });

  it("WEB-12 returns undefined complements for a missing year or no data", () => {
    const empty = { applicantsToSeatRatio: undefined, dropoutRate: undefined, occupancyRate: undefined, successRate: undefined };

    expect(IndicatorBuilder.buildCourseComplementsIndicators("2020", complements as never)).toEqual(empty);
    expect(IndicatorBuilder.buildCourseComplementsIndicators("2024")).toEqual(empty);
  });
});
