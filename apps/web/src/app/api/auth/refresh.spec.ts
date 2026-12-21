import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("/api/auth/refresh", () => {
  it("REFRESH-13 is not exposed by the web app", () => {
    const routeDir = join(__dirname, "refresh");

    for (const file of ["route.ts", "route.tsx", "route.js"]) {
      expect(existsSync(join(routeDir, file))).toBe(false);
    }
  });
});
