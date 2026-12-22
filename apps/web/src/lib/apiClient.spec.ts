import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiResponseError } from "@unidash/api/errors/apiResponse.error";

const API_URL = "http://localhost:3333";
const cookieJar = new Map<string, string>();
const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});

vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("./cookies", () => ({
  COOKIES: { refreshToken: "unidash_refreshToken", token: "unidash_token" },
  Cookies: {
    get: async (name: string) => cookieJar.get(name) ?? null,
    set: async (name: string, value: string) => void cookieJar.set(name, value),
    remove: async (name: string) => void cookieJar.delete(name),
  },
}));

const { ApiClient } = await import("./apiClient");

type FetchCall = { url: string; init: RequestInit };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function authorizationOf(call: FetchCall) {
  return new Headers(call.init.headers).get("authorization");
}

function stubFetch(reply: (call: FetchCall) => Response | Promise<Response>) {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const call = { url: String(url), init };
      calls.push(call);
      return reply(call);
    })
  );
  return calls;
}

const isRefresh = (call: FetchCall) => call.url === `${API_URL}/token/refresh`;

async function makeClient() {
  return new ApiClient().init();
}

describe("ApiClient", () => {
  beforeEach(() => {
    cookieJar.clear();
    cookieJar.set("unidash_token", "old-token");
    cookieJar.set("unidash_refreshToken", "refresh-token");
    redirectMock.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("ASTR-17 renews an expired session and sends the streamed question again", async () => {
    const calls = stubFetch((call) => {
      if (isRefresh(call)) return json({ accessToken: "new-token" });
      return authorizationOf(call) === "Bearer new-token"
        ? new Response('{"n":1}\n{"n":2}\n')
        : json({ message: "Unauthorized", statusCode: 401 }, 401);
    });
    const client = await makeClient();
    const events: unknown[] = [];

    await client.postStream("/ask", { q: 1 }, { onEvent: (event) => events.push(event) });

    expect(events).toEqual([{ n: 1 }, { n: 2 }]);
    expect(calls.filter(isRefresh)).toHaveLength(1);
    expect(calls.at(-1)!.init).toMatchObject({ method: "POST", body: '{"q":1}' });
  });

  it("ASTR-05 delivers each line as it arrives, even when split inside a character", async () => {
    const bytes = new TextEncoder().encode('{"t":"há"}\n{"t":"fim"}\n');
    let push: (from: number, to?: number) => void = () => {};
    let close = () => {};
    stubFetch(
      () =>
        new Response(
          new ReadableStream({
            start(controller) {
              push = (from, to) => controller.enqueue(bytes.slice(from, to));
              close = () => controller.close();
            },
          })
        )
    );
    const client = await makeClient();
    const events: unknown[] = [];
    const finished = client.postStream("/ask", {}, { onEvent: (event) => events.push(event) });

    await vi.waitFor(() => push(0, 8));
    push(8, 14);
    await vi.waitFor(() => expect(events).toEqual([{ t: "há" }]));

    push(14);
    close();
    await finished;
    expect(events).toEqual([{ t: "há" }, { t: "fim" }]);
  });

  it("WEB-10 refreshes once on a 401, stores the new token and retries the request with it", async () => {
    const calls = stubFetch((call) => {
      if (isRefresh(call)) return json({ accessToken: "new-token" });
      return authorizationOf(call) === "Bearer new-token"
        ? json({ courses: ["c1"] })
        : json({ message: "Unauthorized", statusCode: 401 }, 401);
    });
    const client = await makeClient();

    const response = await client.get("/courses");

    expect(response).toEqual({ courses: ["c1"] });
    expect(calls.filter(isRefresh)).toHaveLength(1);
    expect(calls.find(isRefresh)!.init.method).toBe("PATCH");
    expect(authorizationOf(calls[0])).toBe("Bearer old-token");
    expect(authorizationOf(calls.at(-1)!)).toBe("Bearer new-token");
    expect(cookieJar.get("unidash_token")).toBe("new-token");
  });

  it("WEB-10 refreshes once for concurrent 401 responses", async () => {
    const calls = stubFetch(async (call) => {
      if (isRefresh(call)) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return json({ accessToken: "new-token" });
      }
      return authorizationOf(call) === "Bearer new-token"
        ? json({ ok: call.url })
        : json({ message: "Unauthorized", statusCode: 401 }, 401);
    });
    const client = await makeClient();

    const responses = await Promise.all([client.get("/a"), client.get("/b")]);

    expect(responses).toEqual([{ ok: `${API_URL}/a?` }, { ok: `${API_URL}/b?` }]);
    expect(calls.filter(isRefresh)).toHaveLength(1);
  });

  it("WEB-10 removes the token cookies and redirects to login when the refresh fails", async () => {
    stubFetch((call) =>
      isRefresh(call)
        ? json({ message: "Invalid refresh", error: "Unauthorized", statusCode: 401 }, 401)
        : json({ message: "Unauthorized", statusCode: 401 }, 401)
    );
    // onRefreshFailure não aguarda clearAuthDataAndRedirect; um redirect que
    // lança viraria rejeição não tratada, então aqui ele só registra a chamada.
    redirectMock.mockImplementationOnce(() => undefined as never);
    const client = await makeClient();

    await expect(client.get("/courses")).rejects.toMatchObject({
      message: "Invalid refresh",
      statusCode: 401,
      endpoint: "/token/refresh",
    });

    expect(redirectMock).toHaveBeenCalledWith("/login");
    expect(cookieJar.has("unidash_token")).toBe(false);
    expect(cookieJar.has("unidash_refreshToken")).toBe(false);
  });

  it("WEB-11 throws an ApiResponseError with the message, error, status and endpoint of a non-2xx response", async () => {
    stubFetch(() =>
      json({ message: "Course not found", error: "Not Found", statusCode: 404 }, 404)
    );
    const client = await makeClient();

    const error = await client.get("/courses/x").catch((e) => e);

    expect(error).toBeInstanceOf(ApiResponseError);
    expect(error).toMatchObject({
      message: "Course not found",
      error: "Not Found",
      statusCode: 404,
      endpoint: "/courses/x",
    });
  });

  it("WEB-11 does not refresh a 401 from the login route", async () => {
    const calls = stubFetch(() =>
      json({ message: "Invalid credentials", error: "Unauthorized", statusCode: 401 }, 401)
    );
    const client = await makeClient();

    await expect(client.post("/sessions", { email: "a", password: "b" })).rejects.toMatchObject({
      statusCode: 401,
      endpoint: "/sessions",
    });
    expect(calls.filter(isRefresh)).toHaveLength(0);
  });

  it("WEB-11 returns null for an empty body", async () => {
    stubFetch(() => new Response("", { status: 200 }));
    const client = await makeClient();

    await expect(client.delete("/courses/1")).resolves.toBeNull();
  });

  it("WEB-11 sends the method, JSON body, query params and the stored bearer token", async () => {
    const calls = stubFetch(() => json({ ok: true }));
    const client = await makeClient();

    await client.post("/courses", { name: "Engenharia" }, { params: { page: "2" } });
    await client.put("/courses/1", { name: "A" });
    await client.patch("/courses/1");
    await client.get("/courses", { params: { name: "Eng" } });

    expect(calls.map((c) => [c.url, c.init.method])).toEqual([
      [`${API_URL}/courses?page=2`, "POST"],
      [`${API_URL}/courses/1?`, "PUT"],
      [`${API_URL}/courses/1?`, "PATCH"],
      [`${API_URL}/courses?name=Eng`, "GET"],
    ]);
    expect(calls[0].init.body).toBe(JSON.stringify({ name: "Engenharia" }));
    expect(calls[2].init.body).toBeNull();
    expect(calls[0].init.credentials).toBe("include");
    expect(authorizationOf(calls[0])).toBe("Bearer old-token");
  });

  it("WEB-11 sends no authorization header when no token is stored", async () => {
    cookieJar.clear();
    const calls = stubFetch(() => json({ ok: true }));
    const client = await makeClient();

    await client.get("/courses-for-guest");

    expect(authorizationOf(calls[0])).toBeNull();
  });

  it("WEB-11 refuses to build without NEXT_PUBLIC_API_URL", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");

    expect(() => new ApiClient()).toThrow("Client Side Base URL is not defined!");

    vi.unstubAllEnvs();
  });
});

class FakeXhr {
  static instances: FakeXhr[] = [];
  static replies: Array<{ status: number; body: string } | "network-error"> = [];
  method = "";
  url = "";
  headers: Record<string, string> = {};
  status = 0;
  responseText = "";
  upload: { onprogress?: (event: ProgressEvent) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  sent?: unknown;

  constructor() {
    FakeXhr.instances.push(this);
  }
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }
  send(body: unknown) {
    this.sent = body;
    const reply = FakeXhr.replies.shift()!;
    queueMicrotask(() => {
      this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 200 } as ProgressEvent);
      if (reply === "network-error") return this.onerror?.();
      this.status = reply.status;
      this.responseText = reply.body;
      this.onload?.();
    });
  }
}

describe("ApiClient.upload", () => {
  beforeEach(() => {
    cookieJar.clear();
    cookieJar.set("unidash_token", "old-token");
    FakeXhr.instances = [];
    FakeXhr.replies = [];
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("WEB-11 posts the form data with the bearer token, reports progress and returns the parsed body", async () => {
    FakeXhr.replies.push({ status: 201, body: JSON.stringify({ uploaded: 3 }) });
    const client = await makeClient();
    const formData = new FormData();
    const onProgress = vi.fn();

    await expect(client.upload("/students/incoming/upload", formData, onProgress)).resolves.toEqual({ uploaded: 3 });

    const [xhr] = FakeXhr.instances;
    expect(xhr.method).toBe("POST");
    expect(xhr.url).toBe(`${API_URL}/students/incoming/upload`);
    expect(xhr.headers.Authorization).toBe("Bearer old-token");
    expect(xhr.sent).toBe(formData);
    expect(onProgress).toHaveBeenCalledWith(25);
  });

  it("WEB-11 rejects with an ApiResponseError for a non-2xx JSON reply", async () => {
    FakeXhr.replies.push({
      status: 400,
      body: JSON.stringify({ message: "Invalid PDF", error: "Bad Request", statusCode: 400 }),
    });
    const client = await makeClient();

    await expect(client.upload("/upload", new FormData())).rejects.toMatchObject({
      message: "Invalid PDF",
      statusCode: 400,
      endpoint: "/upload",
    });
  });

  it("WEB-11 rejects with the status when the error reply is not JSON, and on a network error", async () => {
    FakeXhr.replies.push({ status: 502, body: "<html>" }, "network-error");
    const client = await makeClient();

    await expect(client.upload("/upload", new FormData())).rejects.toThrow("Request failed with status 502");
    await expect(client.upload("/upload", new FormData())).rejects.toThrow("Request failed");
  });

  it("WEB-10 refreshes and resends the upload after a 401", async () => {
    FakeXhr.replies.push({ status: 401, body: "" }, { status: 200, body: "" });
    stubFetch(() => json({ accessToken: "new-token" }));
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const client = await makeClient();

    await expect(client.upload("/upload", new FormData())).resolves.toBeNull();

    expect(FakeXhr.instances.map((x) => x.headers.Authorization)).toEqual([
      "Bearer old-token",
      "Bearer new-token",
    ]);
  });
});
