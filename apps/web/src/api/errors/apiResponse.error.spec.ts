import { describe, expect, it } from "vitest";
import { ApiResponseError } from "./apiResponse.error";

describe("ApiResponseError", () => {
  it("WEB-11 keeps the message, error, status and endpoint of the API reply", () => {
    const error = new ApiResponseError("Not found", "Not Found", 404, "/courses/1");

    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      message: "Not found",
      error: "Not Found",
      statusCode: 404,
      endpoint: "/courses/1",
    });
  });
});
