import { vi } from "vitest";
import type { ZodObject, ZodRawShape } from "zod";

function makeClient() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    upload: vi.fn(),
  };
}

/** Mock do `apiClient` (lado cliente). Use em `vi.mock("@unidash/lib/apiClient", ...)`. */
export const apiClientMock = makeClient();

/** Mock do client retornado por `createApiSSRClient`. */
export const ssrClientMock = makeClient();

/** `redirect` do Next lança para interromper a renderização; o mock imita isso. */
export const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});

export const apiClientModule = { apiClient: apiClientMock };

export const apiClientSSRModule = {
  createApiSSRClient: async () => ssrClientMock,
};

export function resetApiMocks() {
  for (const client of [apiClientMock, ssrClientMock]) {
    for (const fn of Object.values(client)) fn.mockReset();
  }
  redirectMock.mockClear();
}

/** Um valor distinto por campo do schema, para provar que cada campo é enviado. */
export function sampleOf<T extends ZodRawShape>(schema: ZodObject<T>) {
  return Object.fromEntries(
    Object.keys(schema.shape).map((key) => [key, `${key}-value`])
  ) as Record<keyof T, string>;
}
