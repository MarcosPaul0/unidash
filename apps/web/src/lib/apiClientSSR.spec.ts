import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isRedirectError } from "next/dist/client/components/redirect-error";

const API_URL = "http://unidash-api:3333";
const EXPIRED_ACCESS_TOKEN = "expired-access-token-value";
const NEW_ACCESS_TOKEN = "new-access-token-value";
const REFRESH_TOKEN = "refresh-token-secret-value";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined,
  }),
}));

const { createApiSSRClient } = await import("./apiClientSSR");

type FetchCall = { url: string; init: RequestInit };

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function unauthorized() {
  return json(
    { message: "Unauthorized", error: "Unauthorized", statusCode: 401 },
    401
  );
}

function authorizationOf(call: FetchCall) {
  return new Headers(call.init.headers).get("authorization");
}

function isRefresh(call: FetchCall) {
  return call.url.startsWith(`${API_URL}/token/refresh`);
}

/**
 * Fake da API: /token/refresh responde `refreshReply`; os demais endpoints
 * respondem 200 somente com o access token novo, senão 401.
 */
function stubApi({
  refreshReply = () => json({ accessToken: NEW_ACCESS_TOKEN }, 200),
  acceptsNewToken = true,
}: {
  refreshReply?: () => Response | Promise<Response>;
  acceptsNewToken?: boolean;
} = {}) {
  const calls: FetchCall[] = [];

  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const call = { url: String(url), init };
      calls.push(call);

      if (isRefresh(call)) {
        return refreshReply();
      }

      const authorized =
        acceptsNewToken && authorizationOf(call) === `Bearer ${NEW_ACCESS_TOKEN}`;

      return authorized ? json({ items: ["ok"] }, 200) : unauthorized();
    })
  );

  return calls;
}

async function captureRejection(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected the promise to reject");
}

function expectRedirectToLogin(error: unknown) {
  expect(isRedirectError(error)).toBe(true);
  expect((error as { digest: string }).digest).toContain(";/login;");
}

describe("ApiSSRClient refresh", () => {
  let unhandled: unknown[];
  const onUnhandled = (reason: unknown) => unhandled.push(reason);

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SERVER_SIDE_API_URL", API_URL);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://unidash-app:3001");
    cookieJar.clear();
    cookieJar.set("unidash_token", EXPIRED_ACCESS_TOKEN);
    cookieJar.set("unidash_refreshToken", REFRESH_TOKEN);
    unhandled = [];
    process.on("unhandledRejection", onUnhandled);
  });

  afterEach(() => {
    process.off("unhandledRejection", onUnhandled);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("REFRESH-06 calls PATCH on the API refresh endpoint forwarding the user's refresh cookie after a 401", async () => {
    const calls = stubApi();
    const client = await createApiSSRClient();

    await client.get("/admin/me");

    const refreshCalls = calls.filter(isRefresh);
    expect(refreshCalls).toHaveLength(1);
    expect(refreshCalls[0].url).toBe(`${API_URL}/token/refresh`);
    expect(refreshCalls[0].init.method).toBe("PATCH");
    expect(new Headers(refreshCalls[0].init.headers).get("cookie")).toBe(
      `unidash_refreshToken=${REFRESH_TOKEN}`
    );
    expect(calls.every((call) => call.url.startsWith(API_URL))).toBe(true);
  });

  it("REFRESH-07 retries the original request once with the new access token and returns its body", async () => {
    const calls = stubApi();
    const client = await createApiSSRClient();

    const result = await client.get<{ items: string[] }>("/admin/me");

    expect(result).toEqual({ items: ["ok"] });
    const apiCalls = calls.filter((call) => !isRefresh(call));
    expect(apiCalls).toHaveLength(2);
    expect(authorizationOf(apiCalls[0])).toBe(`Bearer ${EXPIRED_ACCESS_TOKEN}`);
    expect(apiCalls[1].url).toBe(apiCalls[0].url);
    expect(authorizationOf(apiCalls[1])).toBe(`Bearer ${NEW_ACCESS_TOKEN}`);
  });

  it("REFRESH-08 does not refresh again and redirects to /login when the retried request is also 401", async () => {
    const calls = stubApi({ acceptsNewToken: false });
    const client = await createApiSSRClient();

    const error = await captureRejection(client.get("/admin/me"));

    expectRedirectToLogin(error);
    expect(calls.filter(isRefresh)).toHaveLength(1);
    expect(calls.filter((call) => !isRefresh(call))).toHaveLength(2);
  });

  it("REFRESH-09 calls the refresh endpoint exactly once for concurrent 401 responses", async () => {
    let releaseRefresh!: () => void;
    const refreshGate = new Promise<void>((resolve) => {
      releaseRefresh = resolve;
    });
    const calls = stubApi({
      refreshReply: async () => {
        await refreshGate;
        return json({ accessToken: NEW_ACCESS_TOKEN }, 200);
      },
    });
    const client = await createApiSSRClient();

    const pending = Promise.all([
      client.get<{ items: string[] }>("/a"),
      client.get<{ items: string[] }>("/b"),
      client.get<{ items: string[] }>("/c"),
    ]);
    await vi.waitFor(() =>
      expect(calls.filter((call) => !isRefresh(call))).toHaveLength(3)
    );
    releaseRefresh();

    const results = await pending;

    expect(results).toEqual([
      { items: ["ok"] },
      { items: ["ok"] },
      { items: ["ok"] },
    ]);
    expect(calls.filter(isRefresh)).toHaveLength(1);
  });

  it("REFRESH-09 does not refresh again when a 401 for the old token arrives after the refresh finished", async () => {
    const calls: FetchCall[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit = {}) => {
        const call = { url: String(url), init };
        calls.push(call);
        if (isRefresh(call)) {
          return json({ accessToken: NEW_ACCESS_TOKEN }, 200);
        }
        if (authorizationOf(call) === `Bearer ${NEW_ACCESS_TOKEN}`) {
          return json({ items: ["ok"] }, 200);
        }
        if (call.url.startsWith(`${API_URL}/slow`)) {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        return unauthorized();
      })
    );
    const client = await createApiSSRClient();

    const results = await Promise.all([
      client.get<{ items: string[] }>("/fast"),
      client.get<{ items: string[] }>("/slow"),
    ]);

    expect(results).toEqual([{ items: ["ok"] }, { items: ["ok"] }]);
    expect(calls.filter(isRefresh)).toHaveLength(1);
  });

  it("REFRESH-10 rejects with the /login redirect when the refresh responds 401", async () => {
    stubApi({ refreshReply: () => unauthorized() });
    const client = await createApiSSRClient();

    const error = await captureRejection(client.get("/admin/me"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expectRedirectToLogin(error);
    expect(unhandled).toEqual([]);
  });

  it("REFRESH-10 rejects with the /login redirect when the refresh request throws a network error", async () => {
    stubApi({
      refreshReply: () => {
        throw new TypeError("fetch failed");
      },
    });
    const client = await createApiSSRClient();

    const error = await captureRejection(client.get("/admin/me"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expectRedirectToLogin(error);
    expect(unhandled).toEqual([]);
  });

  it("REFRESH-12 redirects to /login without calling the refresh endpoint when there is no refresh cookie", async () => {
    cookieJar.delete("unidash_refreshToken");
    const calls = stubApi();
    const client = await createApiSSRClient();

    const error = await captureRejection(client.get("/admin/me"));

    expectRedirectToLogin(error);
    expect(calls.filter(isRefresh)).toHaveLength(0);
  });
});

describe("ApiSSRClient refresh logging", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SERVER_SIDE_API_URL", API_URL);
    cookieJar.clear();
    cookieJar.set("unidash_token", EXPIRED_ACCESS_TOKEN);
    cookieJar.set("unidash_refreshToken", REFRESH_TOKEN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("REFRESH-11 never writes a token to the log when the SSR refresh fails", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map(
      (method) => vi.spyOn(console, method).mockImplementation(() => {})
    );
    stubApi({ refreshReply: () => unauthorized() });
    const client = await createApiSSRClient();

    const error = await captureRejection(client.get("/admin/me"));

    expectRedirectToLogin(error);
    const text = spies
      .flatMap((spy) => spy.mock.calls.flat())
      .map((arg) => (arg instanceof Error ? arg.message : String(arg)))
      .join(" ");
    expect(text).not.toContain(EXPIRED_ACCESS_TOKEN);
    expect(text).not.toContain(REFRESH_TOKEN);
  });
});
