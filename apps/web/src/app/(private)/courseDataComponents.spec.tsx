import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { COURSE_DATA_COMPONENTS } from "@unidash/test/courseDataComponents";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { APP_ROUTES } from "@unidash/routes/app.routes";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);

const CURRENT_YEAR = new Date().getFullYear();
const TEXT_VALUE = "Plano de ações do semestre";
const FORBIDDEN_FORM = "Você não tem permissão para realizar essa operação!";
const FORBIDDEN_DIALOG = "Você não tem permissão para realizar esta ação!";
const NO_COURSE = "É necessário selecionar o curso para registrar as informações!";

function submitButton() {
  const buttons = screen.getAllByRole("button") as HTMLButtonElement[];
  return buttons.filter((button) => button.type === "submit").at(-1)!;
}

function numberInputs(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLInputElement>('input[type="number"]'));
}

function textInputs(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>("textarea, input[type='text'], input:not([type])"))
    .filter((input) => input.name);
}

/** Digita 7, 8, 9... em cada campo numérico e um texto em cada campo de texto; devolve o que o usuário preencheu. */
async function fillForm(container: HTMLElement) {
  const filled: Record<string, unknown> = {};
  for (const [index, input] of numberInputs(container).entries()) {
    await userEvent.clear(input);
    await userEvent.type(input, String(7 + index));
    filled[input.name] = 7 + index;
  }
  for (const input of textInputs(container)) {
    await userEvent.clear(input);
    await userEvent.type(input, TEXT_VALUE);
    filled[input.name] = TEXT_VALUE;
  }
  return filled;
}

type ZodLike = { _zod: { def: { type: string; innerType?: ZodLike } } };

function isTextField(field: ZodLike): boolean {
  const { def } = field._zod;
  return def.type === "optional" ? isTextField(def.innerType!) : def.type === "string";
}

/** Um registro com valores distintos: texto nos campos string do schema, números nos demais. */
function recordOf(schema: { shape: Record<string, unknown> }) {
  const record: Record<string, unknown> = { id: "record-1", year: 2023, semester: "second" };
  Object.entries(schema.shape)
    .filter(([key]) => !["year", "semester"].includes(key))
    .forEach(([key, field], index) => {
      record[key] = isTextField(field as ZodLike) ? `${TEXT_VALUE} ${index}` : 40 + index;
    });
  return record;
}

function apiError(statusCode: number) {
  return new ApiResponseError("API error", "Error", statusCode as never, "/x");
}

describe.each(COURSE_DATA_COMPONENTS)("$resource components", (entry) => {
  const { resource, RegisterForm, EditForm, DeleteDialog, Table, Actions, schema } = entry;
  const service = entry.service as Record<"register" | "update" | "delete", (...args: unknown[]) => Promise<void>>;
  const listRoute = (APP_ROUTES.private as Record<string, string>)[resource];
  const editRoute = (APP_ROUTES.private as Record<string, string>)[`edit${resource[0].toUpperCase()}${resource.slice(1)}`];
  const record = recordOf(schema);
  const idProp = { [`${resource}Id`]: "record-1" };

  beforeEach(() => {
    resetUiMocks();
    resetStores();
    vi.restoreAllMocks();
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
  });

  if (entry.genericForms) {
    describe("register form", () => {
      it(`WEB-18 ${resource} registers what the user typed for the active course and goes to the list`, async () => {
        const register = vi.spyOn(service, "register").mockResolvedValue();
        const { container } = render(<RegisterForm />);

        const filled = await fillForm(container);
        await userEvent.click(submitButton());

        await waitFor(() => expect(register).toHaveBeenCalledTimes(1));
        expect(register).toHaveBeenCalledWith("course-1", {
          year: CURRENT_YEAR,
          semester: "first",
          ...filled,
        });
        expect(toastMock.success).toHaveBeenCalledTimes(1);
        expect(routerMock.push).toHaveBeenCalledWith(`${listRoute}course-1`);
      });

      it(`WEB-19 ${resource} shows the schema message and does not register a negative number`, async () => {
        const register = vi.spyOn(service, "register").mockResolvedValue();
        const { container } = render(<RegisterForm />);
        await fillForm(container);

        const [first] = numberInputs(container);
        await userEvent.clear(first);
        await userEvent.type(first, "-1");
        await userEvent.click(submitButton());

        const field = first.closest('[data-slot="form-item"]') as HTMLElement;
        await waitFor(() =>
          expect(field.querySelector('[data-slot="form-message"]')?.textContent).toMatch(/\S/)
        );
        expect(register).not.toHaveBeenCalled();
      });

      it(`WEB-20 ${resource} shows the mapped message when the API refuses the register`, async () => {
        vi.spyOn(service, "register").mockRejectedValue(apiError(403));
        const { container } = render(<RegisterForm />);
        await fillForm(container);

        await userEvent.click(submitButton());

        await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith(FORBIDDEN_FORM));
        expect(routerMock.push).not.toHaveBeenCalled();
      });

      it(`WEB-20 ${resource} asks for a course and does not register without an active course`, async () => {
        signIn("admin", { activeCourse: null, courses: [makeCourse()] });
        const register = vi.spyOn(service, "register").mockResolvedValue();
        const { container } = render(<RegisterForm />);
        await fillForm(container);

        await userEvent.click(submitButton());

        await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith(NO_COURSE));
        expect(register).not.toHaveBeenCalled();
      });
    });

    describe("edit form", () => {
      it(`WEB-18 ${resource} starts with the record values and updates it with the user's change`, async () => {
        const update = vi.spyOn(service, "update").mockResolvedValue();
        const { container } = render(<EditForm {...{ [resource]: record }} />);
        const [first] = numberInputs(container);
        expect(first).toHaveValue(record[first.name] as number);

        await userEvent.clear(first);
        await userEvent.type(first, "99");
        await userEvent.click(submitButton());

        await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
        const { id, ...values } = record;
        expect(update).toHaveBeenCalledWith(id, expect.objectContaining({ ...values, [first.name]: 99 }));
        expect(toastMock.success).toHaveBeenCalledTimes(1);
      });

      it(`WEB-20 ${resource} shows the mapped message when the API refuses the update`, async () => {
        vi.spyOn(service, "update").mockRejectedValue(apiError(403));
        render(<EditForm {...{ [resource]: record }} />);

        await userEvent.click(submitButton());

        await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith(FORBIDDEN_FORM));
      });

      it(`WEB-20 ${resource} asks for a course and does not update without an active course`, async () => {
        signIn("admin", { activeCourse: null, courses: [makeCourse()] });
        const update = vi.spyOn(service, "update").mockResolvedValue();
        render(<EditForm {...{ [resource]: record }} />);

        await userEvent.click(submitButton());

        await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith(NO_COURSE));
        expect(update).not.toHaveBeenCalled();
      });
    });
  }

  describe("delete dialog", () => {
    async function openDialog() {
      render(<DeleteDialog {...idProp} />);
      await userEvent.click(screen.getByRole("button"));
      return screen.getByRole("dialog");
    }

    it(`WEB-21 ${resource} deletes the record, shows the success toast and refreshes the route on confirm`, async () => {
      const remove = vi.spyOn(service, "delete").mockResolvedValue();
      const dialog = await openDialog();

      await userEvent.click(within(dialog).getByRole("button", { name: "Sim, remover" }));

      await waitFor(() => expect(remove).toHaveBeenCalledWith("record-1"));
      expect(toastMock.success).toHaveBeenCalledTimes(1);
      expect(routerMock.refresh).toHaveBeenCalledTimes(1);
    });

    it(`WEB-21 ${resource} does not delete when the user cancels`, async () => {
      const remove = vi.spyOn(service, "delete").mockResolvedValue();
      const dialog = await openDialog();

      await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(remove).not.toHaveBeenCalled();
    });

    it(`WEB-20 ${resource} shows the mapped message when the API refuses the delete`, async () => {
      vi.spyOn(service, "delete").mockRejectedValue(apiError(403));
      const dialog = await openDialog();

      await userEvent.click(within(dialog).getByRole("button", { name: "Sim, remover" }));

      await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith(FORBIDDEN_DIALOG));
      expect(routerMock.refresh).not.toHaveBeenCalled();
    });
  });

  describe("table and actions", () => {
    it(`WEB-22 ${resource} table shows one row per record with its year, semester and values`, () => {
      const second = { ...record, id: "record-2", year: 2022, semester: "first" };
      render(<Table {...{ [resource]: [record, second] }} />);

      const rows = screen.getAllByRole("row").slice(1);
      expect(rows).toHaveLength(2);
      expect(rows[0]).toHaveTextContent("2023");
      expect(rows[0]).toHaveTextContent("Segundo semestre");
      expect(rows[1]).toHaveTextContent("2022");
      expect(rows[1]).toHaveTextContent("Primeiro semestre");

      const values = Object.values(record).map(String);
      const shown = within(rows[0]).getAllByRole("cell").map((cell) => cell.textContent ?? "").filter((text) => /^\d+$/.test(text));
      expect(shown.length).toBeGreaterThan(0);
      for (const text of shown) expect(values).toContain(text);
    });

    it(`WEB-22 ${resource} table shows only the header without records`, () => {
      render(<Table {...{ [resource]: [] }} />);

      expect(screen.getAllByRole("row")).toHaveLength(1);
    });

    it(`WEB-24 ${resource} actions offer the delete dialog${entry.hasEditLink ? " and link to the edit page" : ""}`, async () => {
      render(<Actions {...idProp} />);

      if (entry.hasEditLink) {
        expect(screen.getByRole("link")).toHaveAttribute("href", `${editRoute}record-1`);
      } else {
        expect(screen.queryByRole("link")).toBeNull();
      }
      const trigger = screen.getAllByRole("button").at(-1)!;
      await userEvent.click(trigger);
      expect(screen.getByRole("dialog")).toHaveTextContent("Sim, remover");
    });
  });
});
