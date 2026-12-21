import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("WEB-11 joins conditional classes and lets the last conflicting tailwind class win", () => {
    expect(cn("px-2 text-sm", false && "hidden", "px-4", { "font-bold": true })).toBe(
      "text-sm px-4 font-bold"
    );
  });
});
