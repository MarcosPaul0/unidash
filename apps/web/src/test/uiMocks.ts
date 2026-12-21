import { vi } from "vitest";

export const routerMock = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  prefetch: vi.fn(),
};

export const searchParamsMock = { current: new URLSearchParams() };
export const pathnameMock = { current: "/dashboard" };
export const paramsMock: { current: Record<string, string> } = { current: {} };

/** Módulo falso de `next/navigation` para `vi.mock`. */
export const nextNavigationModule = {
  useRouter: () => routerMock,
  usePathname: () => pathnameMock.current,
  useSearchParams: () => searchParamsMock.current,
  useParams: () => paramsMock.current,
  redirect: vi.fn(),
};

export const toastMock = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};

/** Módulo falso de `@unidash/utils/toast.util` para `vi.mock`. */
export const toastModule = { Toast: toastMock };

export function resetUiMocks() {
  for (const fn of [...Object.values(routerMock), ...Object.values(toastMock)]) {
    fn.mockReset();
  }
  nextNavigationModule.redirect.mockReset();
  searchParamsMock.current = new URLSearchParams();
  pathnameMock.current = "/dashboard";
  paramsMock.current = {};
}
