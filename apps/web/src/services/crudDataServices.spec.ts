import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiClientMock,
  redirectMock,
  resetApiMocks,
  sampleOf,
  ssrClientMock,
} from "@unidash/test/apiMocks";
import { UNIDASH_API_ROUTES } from "@unidash/routes/unidashApi.routes";
import { APP_ROUTES } from "@unidash/routes/app.routes";

vi.mock("@unidash/lib/apiClient", async () => (await import("@unidash/test/apiMocks")).apiClientModule);
vi.mock("@unidash/lib/apiClientSSR", async () => (await import("@unidash/test/apiMocks")).apiClientSSRModule);
vi.mock("next/navigation", async () => ({
  redirect: (await import("@unidash/test/apiMocks")).redirectMock,
}));

import * as dtos from "@unidash/test/crudDataResources";

type Methods = Record<string, (...args: unknown[]) => Promise<unknown>>;
const methodsOf = (service: object) => service as unknown as Methods;

const PAGINATION = { page: 2, itemsPerPage: 10 };
const RESPONSE = { data: [{ id: "record-1" }], totalItems: 1, totalPages: 1 };

describe.each(dtos.COURSE_DATA_RESOURCES)(
  "$resource services",
  (entry) => {
    const { resource, Builder, schema, filterSchema } = entry;
    const CSService = methodsOf(entry.CSService);
    const SSRService = methodsOf(entry.SSRService);
    const validFilters = entry.validFilters ?? {
      year: "2024",
      semester: "second",
    };
    const routes = UNIDASH_API_ROUTES[resource] as Record<string, string>;

    beforeEach(() => resetApiMocks());

    it(`WEB-06 ${resource} getAll gets the course list with the pagination params and returns the response`, async () => {
      apiClientMock.get.mockResolvedValue(RESPONSE);

      const response = await CSService.getAll("course-1", PAGINATION);

      expect(apiClientMock.get).toHaveBeenCalledWith(
        `${routes.getAll}course-1`,
        { params: PAGINATION }
      );
      expect(response).toBe(RESPONSE);
    });

    it(`WEB-06 ${resource} register posts every DTO field with the course id`, async () => {
      const dto = sampleOf(schema);

      await CSService.register("course-1", dto);

      expect(apiClientMock.post).toHaveBeenCalledWith(routes.register, {
        courseId: "course-1",
        ...dto,
      });
    });

    it(`WEB-06 ${resource} update patches every DTO field to the record route`, async () => {
      const dto = sampleOf(schema);

      await CSService.update("record-1", dto);

      expect(apiClientMock.patch).toHaveBeenCalledWith(
        `${routes.update}record-1`,
        dto
      );
    });

    it(`WEB-06 ${resource} delete deletes the record route`, async () => {
      await CSService.delete("record-1");

      expect(apiClientMock.delete).toHaveBeenCalledWith(
        `${routes.delete}record-1`
      );
    });

    it(`WEB-07 ${resource} SSR getAll and getById return the response`, async () => {
      ssrClientMock.get.mockResolvedValue(RESPONSE);

      await expect(SSRService.getAll("course-1", PAGINATION)).resolves.toBe(
        RESPONSE
      );
      await expect(SSRService.getById("record-1")).resolves.toBe(RESPONSE);
      expect(ssrClientMock.get).toHaveBeenNthCalledWith(
        1,
        `${routes.getAll}course-1`,
        { params: PAGINATION }
      );
      expect(ssrClientMock.get).toHaveBeenNthCalledWith(
        2,
        `${routes.getById}record-1`
      );
    });

    it(`WEB-07 ${resource} SSR getAll redirects to the dashboard when the client returns null`, async () => {
      ssrClientMock.get.mockResolvedValue(null);

      await expect(SSRService.getAll("course-1")).rejects.toThrow(
        "NEXT_REDIRECT"
      );
      expect(redirectMock).toHaveBeenCalledWith(APP_ROUTES.private.dashboard);
    });

    it(`WEB-07 ${resource} SSR getById redirects to the dashboard when the client returns null`, async () => {
      ssrClientMock.get.mockResolvedValue(null);

      await expect(SSRService.getById("record-1")).rejects.toThrow(
        "NEXT_REDIRECT"
      );
      expect(redirectMock).toHaveBeenCalledWith(APP_ROUTES.private.dashboard);
    });

    it(`WEB-08 ${resource} params builder keeps valid year and semester filters with the pagination`, () => {
      const params = new Builder()
        .applyPagination(PAGINATION)
        .applyFilters(validFilters as never)
        .build();

      expect(params).toEqual({ ...PAGINATION, year: "2024", semester: "second" });
    });

    it(`WEB-08 ${resource} params builder drops filters that fail the schema`, () => {
      expect(filterSchema.safeParse({ year: "3000", semester: "first" }).success).toBe(false);

      const params = new Builder()
        .applyPagination(PAGINATION)
        .applyFilters({ year: "3000", semester: "first" } as never)
        .build();

      expect(params).toEqual(PAGINATION);
    });

    it(`WEB-08 ${resource} params builder defaults the page to 1`, () => {
      expect(new Builder().applyPagination(undefined).applyFilters(undefined).build()).toEqual({ page: 1 });
    });
  }
);

describe.each(dtos.TEACHER_DATA_RESOURCES)(
  "$resource services",
  ({ resource, Builder, schema, hasGetAllForTeacher, registersWithCourse, ...entry }) => {
    const CSService = methodsOf(entry.CSService);
    const SSRService = methodsOf(entry.SSRService);
    const { register, registerByTeacher } = CSService;
    const courseArgs = registersWithCourse ? ["course-1"] : [];
    const courseBody = registersWithCourse ? { courseId: "course-1" } : {};
    const routes = UNIDASH_API_ROUTES[resource] as Record<string, string>;

    beforeEach(() => resetApiMocks());

    it(`WEB-06 ${resource} getAll gets the course list with the pagination params`, async () => {
      apiClientMock.get.mockResolvedValue(RESPONSE);

      await expect(CSService.getAll("course-1", PAGINATION)).resolves.toBe(RESPONSE);
      expect(apiClientMock.get).toHaveBeenCalledWith(`${routes.getAll}course-1`, {
        params: PAGINATION,
      });
    });

    it(`WEB-06 ${resource} register posts every DTO field with the teacher id (and the course id where it takes one)`, async () => {
      const dto = sampleOf(schema);

      await register(...courseArgs, "teacher-1", dto);

      expect(apiClientMock.post).toHaveBeenCalledWith(routes.register, {
        ...courseBody,
        teacherId: "teacher-1",
        ...dto,
      });
    });

    it(`WEB-06 ${resource} registerByTeacher posts every DTO field to the teacher route`, async () => {
      const dto = sampleOf(schema);

      await registerByTeacher(...courseArgs, dto);

      expect(apiClientMock.post).toHaveBeenCalledWith(routes.registerForTeacher, {
        ...courseBody,
        ...dto,
      });
    });

    it(`WEB-06 ${resource} delete deletes the record route`, async () => {
      await CSService.delete("record-1");

      expect(apiClientMock.delete).toHaveBeenCalledWith(`${routes.delete}record-1`);
    });

    it(`WEB-07 ${resource} SSR getAll returns the response, null included, without redirecting`, async () => {
      ssrClientMock.get.mockResolvedValueOnce(RESPONSE).mockResolvedValueOnce(null);

      await expect(SSRService.getAll("course-1", PAGINATION)).resolves.toBe(RESPONSE);
      await expect(SSRService.getAll("course-1")).resolves.toBeNull();
      expect(ssrClientMock.get).toHaveBeenNthCalledWith(1, `${routes.getAll}course-1`, {
        params: PAGINATION,
      });
      expect(redirectMock).not.toHaveBeenCalled();
    });

    if (hasGetAllForTeacher) {
      it(`WEB-07 ${resource} SSR getAllForTeacher gets the teacher route`, async () => {
        ssrClientMock.get.mockResolvedValue(RESPONSE);

        await expect(
          SSRService.getAllForTeacher(PAGINATION)
        ).resolves.toBe(RESPONSE);
        expect(ssrClientMock.get).toHaveBeenCalledWith(routes.getAllForTeacher, {
          params: PAGINATION,
        });
      });
    }

    it(`WEB-08 ${resource} params builder keeps valid filters and drops invalid ones`, () => {
      expect(
        new Builder().applyPagination(PAGINATION).applyFilters({ year: "2024", semester: "first" }).build()
      ).toEqual({ ...PAGINATION, year: "2024", semester: "first" });
      expect(
        new Builder().applyPagination(PAGINATION).applyFilters({ year: "abc" } as never).build()
      ).toEqual(PAGINATION);
    });
  }
);
