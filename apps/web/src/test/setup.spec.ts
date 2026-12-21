import { describe, expect, it } from "vitest";
import { assertNoUnstubbedFetch } from "./setup";

describe("fetch guard", () => {
  it("WEB-05 fails the test when fetch is called without a stub", async () => {
    await expect(fetch("http://localhost:3333/courses")).rejects.toThrow(
      "fetch não stubado: http://localhost:3333/courses"
    );

    expect(() => assertNoUnstubbedFetch()).toThrow(
      /http:\/\/localhost:3333\/courses/
    );
    expect(() => assertNoUnstubbedFetch()).not.toThrow();
  });

  it("WEB-05 fails the test for any external host", async () => {
    await expect(fetch(new URL("https://example.com/x"))).rejects.toThrow();

    expect(() => assertNoUnstubbedFetch()).toThrow(/https:\/\/example.com\/x/);
  });

  it("WEB-05 lets a 127.0.0.1 URL reach the real fetch", async () => {
    await expect(fetch("http://127.0.0.1:1/validate-token")).rejects.toThrow(
      "fetch failed"
    );

    expect(() => assertNoUnstubbedFetch()).not.toThrow();
  });
});
