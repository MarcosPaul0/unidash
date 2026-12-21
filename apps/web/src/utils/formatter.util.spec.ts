import { describe, expect, it } from "vitest";
import { Formatter } from "./formatter.util";

describe("Formatter", () => {
  it("WEB-13 getInitials returns the first letters of the first two names", () => {
    expect(Formatter.getInitials("Maria Souza Lima")).toBe("MS");
  });

  it("WEB-13 getInitials returns the first two letters in upper case for a single name", () => {
    expect(Formatter.getInitials("maria")).toBe("MA");
  });

  it("WEB-13 getInitials returns an empty string with no name", () => {
    expect(Formatter.getInitials()).toBe("");
  });

  it("WEB-13 registerDate formats the date in pt-BR medium style", () => {
    expect(Formatter.registerDate("2024-01-15T12:00:00.000Z")).toBe("15 de jan. de 2024");
    expect(Formatter.registerDate(new Date(2023, 11, 2))).toBe("2 de dez. de 2023");
  });

  it("WEB-13 getIndicatorsPeriod formats the year range", () => {
    expect(Formatter.getIndicatorsPeriod(2020, 2024)).toBe("(2020-2024)");
    expect(Formatter.getIndicatorsPeriod(2020)).toBe("(2020)");
    expect(Formatter.getIndicatorsPeriod(null, 2024)).toBe("");
  });

  it("WEB-13 toPercentage formats a ratio as a pt-BR percentage and shows -- with no value", () => {
    expect(Formatter.toPercentage(0.255)).toBe("26%");
    expect(Formatter.toPercentage()).toBe("--");
  });

  it("WEB-13 toDecimal formats a number in pt-BR and shows -- with no value", () => {
    expect(Formatter.toDecimal(1234.5)).toBe("1.234,5");
    expect(Formatter.toDecimal()).toBe("--");
  });

  it("WEB-13 getChartLabel returns the mapped label or the value itself", () => {
    const mapper = { first: "1º semestre" };

    expect(Formatter.getChartLabel("first", mapper)).toBe("1º semestre");
    expect(Formatter.getChartLabel("other", mapper)).toBe("other");
  });
});
