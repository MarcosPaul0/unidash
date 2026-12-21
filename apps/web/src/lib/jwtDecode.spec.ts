import { describe, expect, it } from "vitest";
import { JwtDecode } from "./jwtDecode";

function tokenWith(payload: object) {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
}

describe("JwtDecode", () => {
  it("WEB-11 returns the payload of a token", () => {
    const payload = { sub: "user-1", userRole: "teacher", iat: 1, exp: 2 };

    expect(JwtDecode.decode(tokenWith(payload))).toEqual(payload);
  });

  it("WEB-11 returns null when there is no token", () => {
    expect(JwtDecode.decode()).toBeNull();
    expect(JwtDecode.decode("")).toBeNull();
  });
});
