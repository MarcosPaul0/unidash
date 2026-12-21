import { describe, expect, it, vi } from "vitest";
import { ExceptionHandler } from "./exception.handler";
import { ApiResponseError } from "./apiResponse.error";

const ERROR_MAP = {
  403: "Você não tem permissão para realizar essa operação!",
  404: "O curso informado não foi encontrado!",
  "Course already exists": "Esse curso já existe!",
};

function apiError(statusCode: number, message = "Some API message") {
  return new ApiResponseError(
    message,
    "Error",
    statusCode as never,
    "/courses"
  );
}

describe("ExceptionHandler", () => {
  it("WEB-09 returns and reports the message mapped to the error status", () => {
    const onError = vi.fn();
    const error = apiError(404);

    const handled = ExceptionHandler.handle({
      error,
      errorMap: ERROR_MAP,
      onError,
    });

    expect(handled).toEqual({
      message: "O curso informado não foi encontrado!",
      statusCode: 404,
      originalError: error,
    });
    expect(onError).toHaveBeenCalledWith(handled);
  });

  it("WEB-09 returns the message mapped to the error message when the status is not mapped", () => {
    const handled = ExceptionHandler.handle({
      error: apiError(409, "Course already exists"),
      errorMap: ERROR_MAP,
    });

    expect(handled.message).toBe("Esse curso já existe!");
    expect(handled.statusCode).toBe(409);
  });

  it("WEB-09 returns the fallback message for an unmapped API error", () => {
    const handled = ExceptionHandler.handle({
      error: apiError(400),
      errorMap: ERROR_MAP,
      fallbackMessage: "Falha ao salvar",
    });

    expect(handled.message).toBe("Falha ao salvar");
  });

  it("WEB-09 returns the fallback message for a 500 even when 500 is mapped", () => {
    const handled = ExceptionHandler.handle({
      error: apiError(500),
      errorMap: { ...ERROR_MAP, 500: "mapeado" },
    });

    expect(handled).toMatchObject({
      message: "Ocorreu um erro inesperado",
      statusCode: 500,
    });
  });

  it("WEB-09 treats an error that is not an ApiResponseError as a 500 with the fallback message", () => {
    for (const error of [new Error("boom"), "boom", undefined]) {
      const handled = ExceptionHandler.handle({ error, errorMap: ERROR_MAP });

      expect(handled).toEqual({
        message: "Ocorreu um erro inesperado",
        statusCode: 500,
        originalError: error,
      });
    }
  });

  it("WEB-09 returns the fallback message when no error map is given", () => {
    const handled = ExceptionHandler.handle({ error: apiError(404) });

    expect(handled).toMatchObject({
      message: "Ocorreu um erro inesperado",
      statusCode: 404,
    });
  });

  it("WEB-09 rethrows an unmapped error when throwOnUnknown is true", () => {
    const error = apiError(400);
    const onError = vi.fn();

    expect(() =>
      ExceptionHandler.handle({
        error,
        errorMap: ERROR_MAP,
        throwOnUnknown: true,
        onError,
      })
    ).toThrow(error);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Ocorreu um erro inesperado" })
    );
  });

  it("WEB-09 does not rethrow a mapped error when throwOnUnknown is true", () => {
    const handled = ExceptionHandler.handle({
      error: apiError(403),
      errorMap: ERROR_MAP,
      throwOnUnknown: true,
    });

    expect(handled.message).toBe(
      "Você não tem permissão para realizar essa operação!"
    );
  });
});
