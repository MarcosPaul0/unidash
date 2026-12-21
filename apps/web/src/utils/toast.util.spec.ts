import { describe, expect, it, vi } from "vitest";

const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: toastMock }));

import { Toast } from "./toast.util";

describe("Toast", () => {
  it.each([
    ["success", "#608d67"],
    ["error", "#df4f51"],
    ["warning", "#fabf2a"],
    ["info", "#4773d3"],
  ] as const)("WEB-13 %s shows the message at the top center for 3s with its color", (kind, background) => {
    Toast[kind]("Registro salvo!");

    expect(toastMock[kind]).toHaveBeenCalledWith("Registro salvo!", {
      position: "top-center",
      duration: 3000,
      style: { color: "#fff", background },
    });
  });
});
