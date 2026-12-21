import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormHarness } from "@unidash/test/form";
import { FormInput } from "./FormInput";
import { FormTextarea } from "./FormTextarea";
import { FormSelect } from "./FormSelect";
import { FormCheckbox } from "./FormCheckbox";
import { FormRadioGroup } from "./FormRadioGroup";
import { FormSwitch } from "./FormSwitch";
import { FormFile } from "./FormFile";

describe("FormInput", () => {
  it("WEB-22 shows the label with the required mark, the helper and submits what the user types", async () => {
    const onSubmit = vi.fn();
    render(
      <FormHarness defaultValues={{ name: "" }} onSubmit={onSubmit}>
        {(control) => (
          <FormInput control={control} name="name" label="Nome" placeholder="Digite o nome" helper="Nome obrigatório" required />
        )}
      </FormHarness>
    );

    expect(screen.getByText("*")).toBeInTheDocument();
    expect(screen.getByText("Nome obrigatório")).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText("Digite o nome"), "Ana");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ name: "Ana" }));
  });

  it("WEB-22 renders the input with its icon and without label or helper when none is given", () => {
    render(
      <FormHarness defaultValues={{ email: "a@b.com" }}>
        {(control) => <FormInput control={control} name="email" icon={<svg data-testid="icon" />} />}
      </FormHarness>
    );

    expect(screen.getByDisplayValue("a@b.com")).toBeInTheDocument();
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    expect(screen.queryByText("*")).toBeNull();
  });
});

describe("FormTextarea", () => {
  it("WEB-22 submits the text the user writes and shows its label and helper", async () => {
    const onSubmit = vi.fn();
    render(
      <FormHarness defaultValues={{ notes: "" }} onSubmit={onSubmit}>
        {(control) => <FormTextarea control={control} name="notes" label="Observações" helper="Máx. 200" placeholder="Escreva" />}
      </FormHarness>
    );

    await userEvent.type(screen.getByPlaceholderText("Escreva"), "Linha 1");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(screen.getByText("Observações")).toBeInTheDocument();
    expect(screen.getByText("Máx. 200")).toBeInTheDocument();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ notes: "Linha 1" }));
  });
});

describe("FormSelect", () => {
  it("WEB-22 submits the option the user picks", async () => {
    const onSubmit = vi.fn();
    render(
      <FormHarness defaultValues={{ semester: "first" }} onSubmit={onSubmit}>
        {(control) => (
          <FormSelect
            control={control}
            name="semester"
            label="Semestre"
            placeholder="Selecione"
            helper="Escolha um semestre"
            required
            options={[
              { label: "1º semestre", value: "first" },
              { label: "2º semestre", value: "second" },
            ]}
          />
        )}
      </FormHarness>
    );

    expect(screen.getByRole("combobox")).toHaveTextContent("1º semestre");
    expect(screen.getByText("Escolha um semestre")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "2º semestre" }));
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ semester: "second" }));
  });
});

describe("FormCheckbox", () => {
  it("WEB-22 adds and removes the checked options from the submitted list", async () => {
    const onSubmit = vi.fn();
    render(
      <FormHarness defaultValues={{ assets: ["car"] }} onSubmit={onSubmit}>
        {(control) => (
          <FormCheckbox
            control={control}
            name="assets"
            helper="Marque os bens"
            options={[
              { label: "Carro", value: "car" },
              { label: "Computador", value: "computer" },
            ]}
          />
        )}
      </FormHarness>
    );

    const [car, computer] = screen.getAllByRole("checkbox");
    expect(car).toBeChecked();
    expect(screen.getByText("Marque os bens")).toBeInTheDocument();

    await userEvent.click(computer);
    await userEvent.click(car);
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ assets: ["computer"] }));
  });
});

describe("FormRadioGroup", () => {
  it("WEB-22 submits the radio option the user picks", async () => {
    const onSubmit = vi.fn();
    render(
      <FormHarness defaultValues={{ nocturnal: "yes" }} onSubmit={onSubmit}>
        {(control) => (
          <FormRadioGroup
            control={control}
            name="nocturnal"
            label="Prefere o noturno?"
            helper="Escolha uma opção"
            options={[
              { label: "Sim", value: "yes" },
              { label: "Não", value: "no" },
            ]}
          />
        )}
      </FormHarness>
    );

    expect(screen.getByRole("radio", { name: "Sim" })).toBeChecked();
    expect(screen.getByText("Prefere o noturno?")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "Não" }));
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ nocturnal: "no" }));
  });
});

describe("FormSwitch", () => {
  it("WEB-22 shows label and description and submits the toggled value", async () => {
    const onSubmit = vi.fn();
    render(
      <FormHarness defaultValues={{ isActive: true }} onSubmit={onSubmit}>
        {(control) => <FormSwitch control={control} name="isActive" label="Ativo" description="Professor pode entrar" />}
      </FormHarness>
    );

    expect(screen.getByText("Professor pode entrar")).toBeInTheDocument();
    expect(screen.getByRole("switch")).toBeChecked();

    await userEvent.click(screen.getByRole("switch"));
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ isActive: false }));
  });
});

describe("FormFile", () => {
  it("WEB-22 shows its label and helper and hands the dropped file to onDrop", async () => {
    const onDrop = vi.fn();
    const { container } = render(
      <FormHarness defaultValues={{ file: null }}>
        {(control) => (
          <FormFile control={control} name="file" label="Arraste o PDF" helper="Somente PDF" onDrop={onDrop} />
        )}
      </FormHarness>
    );

    expect(screen.getByText("Arraste o PDF")).toBeInTheDocument();
    expect(screen.getByText("Somente PDF")).toBeInTheDocument();

    const file = new File(["%PDF"], "alunos.pdf", { type: "application/pdf" });
    await userEvent.upload(container.querySelector('input[type="file"]')!, file);

    await waitFor(() => expect(onDrop.mock.calls[0][0]).toEqual([file]));
  });
});
