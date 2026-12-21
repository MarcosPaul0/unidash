import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, unknown>();
const options: unknown[] = [];

vi.mock("cookies-next", () => ({
  getCookie: async (name: string, opts: unknown) => (options.push(opts), jar.get(name)),
  setCookie: async (name: string, value: unknown, opts: unknown) => (options.push(opts), void jar.set(name, value)),
  deleteCookie: async (name: string, opts: unknown) => (options.push(opts), void jar.delete(name)),
}));

const { Cookies, COOKIES } = await import("./cookies");

describe("Cookies", () => {
  beforeEach(() => {
    jar.clear();
    options.length = 0;
  });

  it("WEB-11 sets, reads and removes a cookie on the root path", async () => {
    await Cookies.set(COOKIES.token, "token-value");
    await expect(Cookies.get(COOKIES.token)).resolves.toBe("token-value");

    await Cookies.remove(COOKIES.token);
    await expect(Cookies.get(COOKIES.token)).resolves.toBeNull();

    expect(options).toEqual(Array(4).fill({ path: "/" }));
  });

  it("WEB-11 names the token cookies as the API expects", () => {
    expect(COOKIES).toEqual({
      refreshToken: "unidash_refreshToken",
      token: "unidash_token",
    });
  });
});
