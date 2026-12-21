import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BaseApiClient } from "./baseApiClient";
import { APP_ROUTES } from "@unidash/routes/app.routes";
import { UNIDASH_API_ROUTES } from "@unidash/routes/unidashApi.routes";
import { COOKIES } from "./cookies";

export class ApiSSRClient extends BaseApiClient {
  protected readonly refreshOncePerRequest = true;

  constructor() {
    const baseUrl = process.env.NEXT_PUBLIC_SERVER_SIDE_API_URL;

    if (!baseUrl) {
      throw new Error("Server Side Base URL is not defined!");
    }

    super(baseUrl);
  }

  protected async getStoredToken(): Promise<string | null> {
    const cookiesSSRStore = await cookies();

    const cookieToken = cookiesSSRStore.get(COOKIES.token);

    return cookieToken?.value || null;
  }

  // Server Components não podem apagar cookies; o login sobrescreve os dois.
  protected async clearAuthDataAndRedirect(): Promise<void> {
    redirect(APP_ROUTES.public.login);
  }

  // Aguarda o redirect para que o NEXT_REDIRECT chegue ao Next em vez de
  // virar uma rejeição não tratada.
  protected async onRefreshFailure(error: unknown): Promise<never> {
    await this.clearAuthDataAndRedirect();
    throw error;
  }

  // No servidor `credentials: "include"` não envia nada: o cookie de refresh
  // da requisição do usuário é repassado explicitamente à API.
  protected async fetchRefresh(): Promise<Response> {
    const cookiesSSRStore = await cookies();
    const refreshToken = cookiesSSRStore.get(COOKIES.refreshToken)?.value;

    if (!refreshToken) {
      throw new Error("Refresh token cookie is missing");
    }

    return await fetch(`${this.baseUrl}${UNIDASH_API_ROUTES.auth.refresh}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: `${COOKIES.refreshToken}=${refreshToken}`,
      },
      cache: "no-store",
    });
  }

  // O token novo vale só para esta renderização: Server Components não gravam
  // cookies; o middleware renova e grava os cookies na próxima navegação.
  protected async manageRefreshResponse(
    refreshResponse: Response
  ): Promise<void> {
    const { accessToken } = await refreshResponse.json();

    this.setAuthorizationWithBearerToken(accessToken);
  }
}

export async function createApiSSRClient() {
  return await new ApiSSRClient().init();
}
