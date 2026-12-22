import { render, screen } from "@testing-library/react";
import { CourseCSService } from "@unidash/services/course/course.cs.service";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { resetUiMocks } from "@unidash/test/uiMocks";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Layout from "./layout";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("./_components/Session", () => ({ Session: () => null }));

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  vi.spyOn(CourseCSService, "getAll").mockResolvedValue({ courses: [makeCourse()] } as never);
});

describe("private layout", () => {
  it("ASWG-01 has the assistant on every private screen", async () => {
    signIn("student");
    render(await Layout({ children: <p>Qualquer tela</p> }));

    expect(screen.getByText("Qualquer tela")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Assistente do curso" })).toBeInTheDocument();
  });

  it("ASWG-07 leaves room for the button after the content of the screen", async () => {
    signIn("student");
    render(await Layout({ children: <p>Qualquer tela</p> }));

    // Botão: 56 px de lado, a 16 px (celular) ou 24 px do fim da tela.
    expect(screen.getByRole("main")).toHaveClass("pb-24", "md:pb-28");
  });

  it("ASWG-06 has no assistant page", () => {
    expect(existsSync(resolve(__dirname, "assistant/page.tsx"))).toBe(false);
  });
});
