import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import middleware from "./middleware";

const API_URL = "http://unidash-api:3333";
const ACCESS_TOKEN = "access-token-secret-value";
const REFRESH_TOKEN = "refresh-token-secret-value";

function makeRequest(pathname: string) {
  return new NextRequest(new URL(pathname, "http://localhost:3000"), {
    headers: {
      cookie: `unidash_token=${ACCESS_TOKEN}; unidash_refreshToken=${REFRESH_TOKEN}`,
    },
  });
}

function loggedText(spy: { mock: { calls: unknown[][] } }) {
  return spy.mock.calls
    .flat()
    .map((arg: unknown) =>
      arg instanceof Error ? `${arg.message} ${String(arg.cause)}` : String(arg)
    )
    .join(" ");
}

describe("middleware session validation", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SERVER_SIDE_API_URL", API_URL);
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function stubFetchNetworkError() {
    const networkError = new TypeError("fetch failed", {
      cause: Object.assign(new Error("getaddrinfo ENOTFOUND unidash-api"), {
        code: "ENOTFOUND",
      }),
    });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(networkError));
    return networkError;
  }

  it("LOGIN-01 redirects to login and clears auth cookies when the validation request throws", async () => {
    stubFetchNetworkError();

    const response = await middleware(makeRequest("/dashboard"));

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/dashboard");

    const setCookie = response.headers.getSetCookie().join("\n");
    expect(setCookie).toMatch(/unidash_token=;/);
    expect(setCookie).toMatch(/unidash_refreshToken=;/);
  });

  it("LOGIN-02 logs the validation URL, the error name and its cause code once when the validation request throws", async () => {
    const networkError = stubFetchNetworkError();

    await middleware(makeRequest("/dashboard"));

    expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    const text = loggedText(consoleErrorSpy);
    expect(text).toContain(`${API_URL}/validate-token`);
    expect(text).toContain(`${networkError.name} (ENOTFOUND)`);
  });

  it("LOGIN-03 never writes the access or refresh token to the log", async () => {
    stubFetchNetworkError();

    await middleware(makeRequest("/dashboard"));

    const text = loggedText(consoleErrorSpy);
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toContain(ACCESS_TOKEN);
    expect(text).not.toContain(REFRESH_TOKEN);
  });

  it("LOGIN-03 never writes the token to the log when the real fetch rejects a malformed token header", async () => {
    vi.stubEnv("NEXT_PUBLIC_SERVER_SIDE_API_URL", "http://127.0.0.1:1");
    const request = new NextRequest(
      new URL("/dashboard", "http://localhost:3000"),
      { headers: { cookie: "unidash_token=SECRETACCESS%0Ainjected" } }
    );

    const response = await middleware(request);

    expect(response.status).toBe(307);
    const text = loggedText(consoleErrorSpy);
    expect(text).toContain("http://127.0.0.1:1/validate-token");
    expect(text).not.toContain("SECRETACCESS");
  });

  it("LOGIN-04 lets a private route through when the API validates the token with 200", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await middleware(makeRequest("/dashboard"));

    expect(fetchMock).toHaveBeenCalledWith(
      `${API_URL}/validate-token`,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: `Bearer ${ACCESS_TOKEN}`,
        }),
      })
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });
});

describe("middleware session refresh", () => {
  const NEW_ACCESS_TOKEN = "new-access-token-value";
  const NEW_REFRESH_TOKEN = "new-refresh-token-value";
  type Call = { url: string; init: RequestInit };

  let consoleSpies: ReturnType<typeof vi.spyOn>[];

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SERVER_SIDE_API_URL", API_URL);
    consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map(
      (method) => vi.spyOn(console, method).mockImplementation(() => {})
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function unauthorized() {
    return new Response(
      JSON.stringify({ message: "Unauthorized", statusCode: 401 }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  function refreshed() {
    return new Response(JSON.stringify({ accessToken: NEW_ACCESS_TOKEN }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": `unidash_refreshToken=${NEW_REFRESH_TOKEN}; Path=/; HttpOnly; Secure; SameSite=Strict`,
      },
    });
  }

  function stubApi(refreshReply: () => Response | Promise<Response>) {
    const calls: Call[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit = {}) => {
        calls.push({ url: String(url), init });
        return String(url).endsWith("/token/refresh")
          ? refreshReply()
          : unauthorized();
      })
    );
    return calls;
  }

  const refreshCalls = (calls: Call[]) =>
    calls.filter((call) => call.url.endsWith("/token/refresh"));

  function expectRedirectToLoginClearingCookies(response: Response) {
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/dashboard");
    const setCookie = response.headers.getSetCookie().join("\n");
    expect(setCookie).toMatch(/unidash_token=;/);
    expect(setCookie).toMatch(/unidash_refreshToken=;/);
  }

  function loggedByAnyConsole() {
    return consoleSpies.map((spy) => loggedText(spy)).join(" ");
  }

  it("REFRESH-01 lets the request through setting the new access and refresh cookies", async () => {
    stubApi(refreshed);

    const response = await middleware(makeRequest("/dashboard"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    const setCookies = response.headers.getSetCookie();
    const token = setCookies.find((c) => c.startsWith("unidash_token="));
    const refresh = setCookies.find((c) =>
      c.startsWith("unidash_refreshToken=")
    );
    expect(token).toMatch(new RegExp(`^unidash_token=${NEW_ACCESS_TOKEN};`));
    expect(refresh).toMatch(
      new RegExp(`^unidash_refreshToken=${NEW_REFRESH_TOKEN};`)
    );
    expect(refresh).toMatch(/HttpOnly/i);
  });

  it("REFRESH-02 hands the new access token to the server render through x-middleware-set-cookie", async () => {
    stubApi(refreshed);

    const response = await middleware(makeRequest("/dashboard"));

    const forwarded = response.headers.get("x-middleware-set-cookie") ?? "";
    expect(forwarded).toContain(`unidash_token=${NEW_ACCESS_TOKEN}`);
    expect(forwarded).not.toContain(ACCESS_TOKEN);
  });

  it("REFRESH-03 calls PATCH on the API refresh endpoint forwarding the refresh cookie", async () => {
    const calls = stubApi(refreshed);

    await middleware(makeRequest("/dashboard"));

    const [refreshCall] = refreshCalls(calls);
    expect(refreshCalls(calls)).toHaveLength(1);
    expect(refreshCall.url).toBe(`${API_URL}/token/refresh`);
    expect(refreshCall.init.method).toBe("PATCH");
    expect(new Headers(refreshCall.init.headers).get("cookie")).toBe(
      `unidash_refreshToken=${REFRESH_TOKEN}`
    );
  });

  it("REFRESH-04 redirects to login and clears both cookies when the refresh responds 401", async () => {
    stubApi(unauthorized);

    const response = await middleware(makeRequest("/dashboard"));

    expectRedirectToLoginClearingCookies(response);
  });

  it("REFRESH-05 redirects to login without calling the refresh endpoint when there is no refresh cookie", async () => {
    const calls = stubApi(refreshed);
    const request = new NextRequest(
      new URL("/dashboard", "http://localhost:3000"),
      { headers: { cookie: `unidash_token=${ACCESS_TOKEN}` } }
    );

    const response = await middleware(request);

    expectRedirectToLoginClearingCookies(response);
    expect(refreshCalls(calls)).toHaveLength(0);
  });

  it("REFRESH-11 never writes a token to the log when the refresh responds 401", async () => {
    stubApi(unauthorized);

    await middleware(makeRequest("/dashboard"));

    const text = loggedByAnyConsole();
    expect(text).not.toContain(ACCESS_TOKEN);
    expect(text).not.toContain(REFRESH_TOKEN);
  });

  it("REFRESH-11 never writes a token to the log when the refresh request throws", async () => {
    stubApi(() => {
      throw new TypeError(`fetch failed for ${REFRESH_TOKEN}`, {
        cause: { code: "ECONNREFUSED" },
      });
    });

    const response = await middleware(makeRequest("/dashboard"));

    expect(response.status).toBe(307);
    const text = loggedByAnyConsole();
    expect(text.length).toBeGreaterThan(0);
    expect(text).not.toContain(ACCESS_TOKEN);
    expect(text).not.toContain(REFRESH_TOKEN);
  });
});
