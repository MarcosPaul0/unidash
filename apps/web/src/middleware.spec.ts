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
