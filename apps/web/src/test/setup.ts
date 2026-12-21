import { afterEach, expect, vi } from "vitest";

const realFetch = globalThis.fetch;
const unstubbedFetchCalls: string[] = [];

function hostOf(input: unknown) {
  const url =
    input instanceof Request ? input.url : String(input as string | URL);

  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/**
 * Qualquer `fetch` que um teste não stubou é rede real: o teste falha (WEB-05).
 * Só o loopback 127.0.0.1 chega ao fetch real (spec Q7).
 */
export const unstubbedFetch = vi.fn(
  async (input: RequestInfo | URL, init?: RequestInit) => {
    if (hostOf(input) === "127.0.0.1") {
      return realFetch(input, init);
    }

    unstubbedFetchCalls.push(String(input instanceof Request ? input.url : input));
    throw new Error(`fetch não stubado: ${String(input)}`);
  }
);

globalThis.fetch = unstubbedFetch as unknown as typeof fetch;

/** Lança quando houve `fetch` sem stub desde a última verificação, e zera o registro. */
export function assertNoUnstubbedFetch() {
  const calls = unstubbedFetchCalls.splice(0);

  expect(
    calls,
    "o teste chamou fetch sem stub (rede real é proibida)"
  ).toEqual([]);
}

afterEach(() => {
  assertNoUnstubbedFetch();
});

if (typeof window !== "undefined") {
  await import("@testing-library/jest-dom/vitest");

  // APIs de layout que o jsdom não implementa e o Radix/Recharts usam.
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver ??= ResizeObserverStub as never;
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as never;

  const { cleanup } = await import("@testing-library/react");

  afterEach(() => {
    cleanup();
  });
}
