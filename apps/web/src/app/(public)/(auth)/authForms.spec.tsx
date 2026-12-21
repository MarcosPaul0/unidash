import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { routerMock, toastMock, resetUiMocks } from "@unidash/test/uiMocks";
import { resetStores } from "@unidash/test/session";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";
import { AuthCSService } from "@unidash/services/auth/auth.cs.service";
import { useAuthStore } from "@unidash/store/auth.store";
import { LoginForm } from "./login/_components/LoginForm";
import { ForgotPasswordForm } from "./forgotPassword/_components/ForgotPasswordForm";
import { RecoverPasswordForm } from "./recoverPassword/[token]/_components/RecoverPasswordForm";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);
vi.mock("@unidash/utils/toast.util", async () => (await import("@unidash/test/uiMocks")).toastModule);

function tokenFor(userRole: string) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256" })}.${encode({ sub: "user-1", userRole, iat: 1, exp: 9999999999 })}.sig`;
}

const TEACHER = { id: "teacher-1", name: "João", role: "teacher" };
const TEACHER_COURSES = [{ id: "tc-1", courseId: "course-1", teacherRole: "normalTeacher" }];

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  document.cookie = "unidash_token=; max-age=0; path=/";
});

describe("LoginForm", () => {
  async function signInWith(email: string, password: string) {
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("E-mail"), email);
    await userEvent.type(screen.getByLabelText("Senha"), password);
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
  }

  it("WEB-18 signs in, stores the token and the session of the token's role and goes to the dashboard", async () => {
    const accessToken = tokenFor("teacher");
    const auth = vi.spyOn(AuthCSService, "auth").mockResolvedValue({ accessToken } as never);
    const getSession = vi
      .spyOn(AuthCSService, "getSessionByRole")
      .mockResolvedValue({ session: TEACHER, teacherCourses: TEACHER_COURSES } as never);

    await signInWith("joao@unifei.edu.br", "secret-123");

    await waitFor(() => expect(routerMock.push).toHaveBeenCalledWith("/dashboard"));
    expect(auth).toHaveBeenCalledWith({ email: "joao@unifei.edu.br", password: "secret-123" });
    expect(getSession).toHaveBeenCalledWith("teacher");
    expect(useAuthStore.getState()).toMatchObject({ session: TEACHER, teacherCourses: TEACHER_COURSES, isAuthenticated: true });
    expect(document.cookie).toContain(`unidash_token=${accessToken}`);
  });

  it("WEB-20 shows the mapped message for wrong credentials and stays on the page", async () => {
    vi.spyOn(AuthCSService, "auth").mockRejectedValue(new ApiResponseError("Invalid", "Unauthorized", 401, "/sessions"));

    await signInWith("joao@unifei.edu.br", "wrong");

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Email ou senha inválida"));
    expect(routerMock.push).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it("FIX-19 asks to wait a minute when the API refuses too many sign-in attempts", async () => {
    vi.spyOn(AuthCSService, "auth").mockRejectedValue(new ApiResponseError("Too Many Requests", undefined as never, 429, "/sessions"));

    await signInWith("joao@unifei.edu.br", "wrong");

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Muitas tentativas. Aguarde um minuto e tente novamente."));
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("WEB-19 does not call the API with an invalid e-mail", async () => {
    const auth = vi.spyOn(AuthCSService, "auth").mockResolvedValue({ accessToken: "x" } as never);

    await signInWith("not-an-email", "secret");

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(auth).not.toHaveBeenCalled();
  });

  it("WEB-24 links to the password recovery page", () => {
    render(<LoginForm />);

    expect(screen.getByRole("link", { name: "Recuperar" })).toHaveAttribute("href", "/forgotPassword");
  });
});

describe("ForgotPasswordForm", () => {
  it("WEB-18 sends the recovery e-mail and shows the success toast", async () => {
    const forgot = vi.spyOn(AuthCSService, "forgotPassword").mockResolvedValue();
    render(<ForgotPasswordForm />);

    await userEvent.type(screen.getByLabelText("E-mail"), "ana@unifei.edu.br");
    await userEvent.click(screen.getByRole("button", { name: "Recuperar senha" }));

    await waitFor(() => expect(forgot).toHaveBeenCalledWith({ email: "ana@unifei.edu.br" }));
    expect(toastMock.success).toHaveBeenCalledWith("Enviamos um email de recuperação de conta. Verifique sua caixa de entrada!");
  });

  it("WEB-20 shows the mapped message for an unknown e-mail", async () => {
    vi.spyOn(AuthCSService, "forgotPassword").mockRejectedValue(new ApiResponseError("x", "x", 404, "/x"));
    render(<ForgotPasswordForm />);

    await userEvent.type(screen.getByLabelText("E-mail"), "ana@unifei.edu.br");
    await userEvent.click(screen.getByRole("button", { name: "Recuperar senha" }));

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Email inválido!"));
  });

  it("FIX-19 asks to wait a minute when the API refuses too many recovery requests", async () => {
    vi.spyOn(AuthCSService, "forgotPassword").mockRejectedValue(new ApiResponseError("Too Many Requests", undefined as never, 429, "/forgot-password"));
    render(<ForgotPasswordForm />);

    await userEvent.type(screen.getByLabelText("E-mail"), "ana@unifei.edu.br");
    await userEvent.click(screen.getByRole("button", { name: "Recuperar senha" }));

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Muitas tentativas. Aguarde um minuto e tente novamente."));
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it("WEB-19 shows the schema message and does not send an invalid e-mail", async () => {
    const forgot = vi.spyOn(AuthCSService, "forgotPassword").mockResolvedValue();
    render(<ForgotPasswordForm />);

    await userEvent.type(screen.getByLabelText("E-mail"), "ana@unifei");
    await userEvent.click(screen.getByRole("button", { name: "Recuperar senha" }));

    const field = screen.getByLabelText("E-mail").closest('[data-slot="form-item"]')!;
    await waitFor(() => expect(field.querySelector('[data-slot="form-message"]')).not.toBeNull());
    expect(forgot).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
  });
});

describe("RecoverPasswordForm", () => {
  async function fill(newPassword: string, confirmation: string) {
    render(<RecoverPasswordForm recoverPasswordToken="reset-token" />);
    await userEvent.type(screen.getByLabelText("Nova senha"), newPassword);
    await userEvent.type(screen.getByLabelText("Corfirme sua nova senha"), confirmation);
    await userEvent.click(screen.getByRole("button", { name: "Definir nova senha" }));
  }

  it("WEB-18 sets the new password with the token and goes to the login", async () => {
    const recover = vi.spyOn(AuthCSService, "recoverPassword").mockResolvedValue();

    await fill("nova-senha-123", "nova-senha-123");

    await waitFor(() =>
      expect(recover).toHaveBeenCalledWith("reset-token", { newPassword: "nova-senha-123", passwordConfirmation: "nova-senha-123" })
    );
    expect(toastMock.success).toHaveBeenCalledWith("A senha foi alterada com sucesso");
    expect(routerMock.push).toHaveBeenCalledWith("/login");
  });

  it("WEB-19 shows that the passwords differ and does not send them", async () => {
    const recover = vi.spyOn(AuthCSService, "recoverPassword").mockResolvedValue();

    await fill("nova-senha-123", "outra-senha-123");

    expect(await screen.findByText("As senhas não coincidem")).toBeInTheDocument();
    expect(recover).not.toHaveBeenCalled();
  });

  it("WEB-20 shows the mapped message when the token is invalid", async () => {
    vi.spyOn(AuthCSService, "recoverPassword").mockRejectedValue(new ApiResponseError("x", "x", 404, "/x"));

    await fill("nova-senha-123", "nova-senha-123");

    await waitFor(() => expect(toastMock.error).toHaveBeenCalledWith("Não foi possível redefinir a senha!"));
    expect(routerMock.push).not.toHaveBeenCalled();
  });
});
