import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { CourseInternshipDataTable } from ".";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);

const INTERNSHIP = {
  id: "record-1",
  year: 2024,
  semester: "first",
  studentMatriculation: "2024000001",
  advisorId: "teacher-1",
  advisorName: "Prof. Ana",
  cityId: "city-1",
  cityName: "Itajubá",
  role: "Analista",
  conclusionTimeInDays: 90,
  employmentType: "internship",
  createdAt: "2024-05-01T00:00:00.000Z",
};

function cnpjCell(enterpriseCnpj: string | null) {
  render(<CourseInternshipDataTable courseInternshipData={[{ ...INTERNSHIP, enterpriseCnpj }] as never} />);
  const column = screen.getAllByRole("columnheader").findIndex((header) => header.textContent === "CNPJ");
  return within(screen.getAllByRole("row")[1]!).getAllByRole("cell")[column];
}

describe("CourseInternshipDataTable", () => {
  it("FIX-08 shows -- in the CNPJ column of an internship without CNPJ", () => {
    expect(cnpjCell(null)).toHaveTextContent(/^--$/);
  });

  it("FIX-08 keeps showing the CNPJ of an internship that has one", () => {
    expect(cnpjCell("12345678000195")).toHaveTextContent(/^12345678000195$/);
  });
});
