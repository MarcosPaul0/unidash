import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiClientMock,
  redirectMock,
  resetApiMocks,
  sampleOf,
  ssrClientMock,
} from "@unidash/test/apiMocks";
import { UNIDASH_API_ROUTES as ROUTES } from "@unidash/routes/unidashApi.routes";
import { APP_ROUTES } from "@unidash/routes/app.routes";
import { registerStudentIncomingDataDtoSchema, registerStudentIncomingFromEmailDataDtoSchema } from "@repo/shared/dtos/studentIncomingData.dto";
import { AuthCSService } from "./auth/auth.cs.service";
import { AuthSSRService } from "./auth/auth.ssr.service";
import { AdminCSService } from "./admin/admin.cs.service";
import { AdminSSRService } from "./admin/admin.ssr.service";
import { CityCSService } from "./city/city.cs.service";
import { CitySSRService } from "./city/city.ssr.service";
import { CourseCSService } from "./course/course.cs.service";
import { CourseSSRService } from "./course/course.ssr.service";
import { StudentCSService } from "./student/student.cs.service";
import { StudentSSRService } from "./student/student.ssr.service";
import { TeacherCSService } from "./teacher/teacher.cs.service";
import { TeacherSSRService } from "./teacher/teacher.ssr.service";
import { TeacherParamsBuilder } from "./teacher/teacherParams.builder";
import { StudentParamsBuilder } from "./student/studentParams.builder";
import { TeacherCourseCSService } from "./teacherCourse/teacherCourse.cs.service";
import { TeacherCoursesSSRService } from "./teacherCourse/teacherCourse.ssr.service";
import { StudentIncomingDataCSService } from "./studentIncomingData/studentIncomingData.cs.service";
import { StudentIncomingDataSSRService } from "./studentIncomingData/studentIncomingData.ssr.service";
import { IndicatorsCSService } from "./indicators/indicators.cs.service";
import { IndicatorsParamsBuilder } from "./indicators/indicatorsParams.builder";

vi.mock("@unidash/lib/apiClient", async () => (await import("@unidash/test/apiMocks")).apiClientModule);
vi.mock("@unidash/lib/apiClientSSR", async () => (await import("@unidash/test/apiMocks")).apiClientSSRModule);
vi.mock("next/navigation", async () => ({
  redirect: (await import("@unidash/test/apiMocks")).redirectMock,
}));

const RESPONSE = { ok: true };
const ADMIN = { id: "admin-1", role: "admin" };
const STUDENT = { id: "student-1", role: "student" };
const TEACHER = { id: "teacher-1", role: "teacher" };
const TEACHER_COURSES = [{ id: "tc-1", courseId: "course-1" }];
const UUID_A = "6f1c1f2e-4f6e-4a8b-9d5e-1a2b3c4d5e6f";
const UUID_B = "7a2d2e3f-5a7f-4b9c-8e6f-2b3c4d5e6f7a";

function stubSessions() {
  apiClientMock.get.mockImplementation(async (url: string) => {
    if (url === ROUTES.admin.getBySession) return { admin: ADMIN };
    if (url === ROUTES.student.getBySession) return { student: STUDENT };
    if (url === ROUTES.teacher.getBySession)
      return { teacher: TEACHER, teacherCourses: TEACHER_COURSES };
    return null;
  });
  ssrClientMock.get.mockImplementation(apiClientMock.get.getMockImplementation()!);
}

beforeEach(() => resetApiMocks());

describe("auth services", () => {
  it("WEB-06 auth posts the credentials to the login route and returns the tokens", async () => {
    apiClientMock.post.mockResolvedValue({ accessToken: "a", refreshToken: "r" });
    const dto = { email: "maria@unidash.com", password: "secret" };

    for (const service of [AuthCSService, AuthSSRService]) {
      await expect(service.auth(dto)).resolves.toEqual({ accessToken: "a", refreshToken: "r" });
    }
    expect(apiClientMock.post).toHaveBeenCalledWith(ROUTES.auth.login, dto);
  });

  it("WEB-06 validateSession gets the validate-token route", async () => {
    await AuthCSService.validateSession();
    await AuthSSRService.validateSession();

    expect(apiClientMock.get).toHaveBeenNthCalledWith(1, ROUTES.auth.validateSession);
    expect(apiClientMock.get).toHaveBeenNthCalledWith(2, ROUTES.auth.validateSession);
  });

  it("WEB-06 getSessionByRole returns the teacher session with its courses", async () => {
    stubSessions();

    await expect(AuthCSService.getSessionByRole("teacher")).resolves.toEqual({
      session: TEACHER,
      teacherCourses: TEACHER_COURSES,
    });
  });

  it("WEB-06 getSessionByRole returns the student and admin sessions with no teacher courses", async () => {
    stubSessions();

    await expect(AuthCSService.getSessionByRole("student")).resolves.toEqual({ session: STUDENT, teacherCourses: [] });
    await expect(AuthCSService.getSessionByRole("admin")).resolves.toEqual({ session: ADMIN, teacherCourses: [] });
  });

  it("WEB-06 getSessionByRole returns no session for an unknown role", async () => {
    await expect(AuthCSService.getSessionByRole("guest" as never)).resolves.toEqual({ session: null, teacherCourses: [] });
    expect(apiClientMock.get).not.toHaveBeenCalled();
  });

  it("WEB-07 SSR getSessionByRole returns the user of each role", async () => {
    stubSessions();

    await expect(AuthSSRService.getSessionByRole("admin")).resolves.toEqual(ADMIN);
    await expect(AuthSSRService.getSessionByRole("student")).resolves.toEqual(STUDENT);
    await expect(AuthSSRService.getSessionByRole("teacher")).resolves.toEqual(TEACHER);
  });

  it("WEB-06 forgotPassword posts the e-mail to the forgot-password route", async () => {
    await AuthCSService.forgotPassword({ email: "maria@unidash.com" });

    expect(apiClientMock.post).toHaveBeenCalledWith(ROUTES.auth.forgotPassword, { email: "maria@unidash.com" });
  });

  it("WEB-06 recoverPassword patches the new password with the reset token, without the confirmation", async () => {
    await AuthCSService.recoverPassword("reset-token", {
      newPassword: "new-password-123",
      passwordConfirmation: "new-password-123",
    });

    expect(apiClientMock.patch).toHaveBeenCalledWith(ROUTES.auth.recoverPassword, {
      newPassword: "new-password-123",
      passwordResetToken: "reset-token",
    });
  });
});

describe("admin services", () => {
  it("WEB-06 getBySession gets the admin session in the client and the server", async () => {
    stubSessions();

    await expect(AdminCSService.getBySession()).resolves.toEqual({ admin: ADMIN });
    await expect(AdminSSRService.getBySession()).resolves.toEqual({ admin: ADMIN });
  });
});

describe("city services", () => {
  it("WEB-06 getAll sends the name filter in the client and the server", async () => {
    apiClientMock.get.mockResolvedValue(RESPONSE);
    ssrClientMock.get.mockResolvedValue(RESPONSE);

    await expect(CityCSService.getAll({ name: "Rio" })).resolves.toBe(RESPONSE);
    await expect(CitySSRService.getAll({ name: "Rio" })).resolves.toBe(RESPONSE);

    expect(apiClientMock.get).toHaveBeenCalledWith(ROUTES.city.getAll, { params: { name: "Rio" } });
    expect(ssrClientMock.get).toHaveBeenCalledWith(ROUTES.city.getAll, { params: { name: "Rio" } });
  });

  it("WEB-08 getAll sends no params without a name filter", async () => {
    await CityCSService.getAll();

    expect(apiClientMock.get).toHaveBeenCalledWith(ROUTES.city.getAll, { params: {} });
  });
});

describe("course services", () => {
  it("WEB-06 getAll and getAllForGuest send the name filter to their routes", async () => {
    apiClientMock.get.mockResolvedValue(RESPONSE);

    await expect(CourseCSService.getAll({ name: "Computação" })).resolves.toBe(RESPONSE);
    await expect(CourseCSService.getAllForGuest()).resolves.toBe(RESPONSE);

    expect(apiClientMock.get).toHaveBeenNthCalledWith(1, ROUTES.course.getAll, { params: { name: "Computação" } });
    expect(apiClientMock.get).toHaveBeenNthCalledWith(2, ROUTES.course.getAllForGuest, { params: {} });
  });

  it("WEB-06 register, update and delete send the course name to their routes", async () => {
    await CourseCSService.register({ name: "Engenharia" });
    await CourseCSService.update("course-1", { name: "Engenharia Civil" });
    await CourseCSService.delete("course-1");

    expect(apiClientMock.post).toHaveBeenCalledWith(ROUTES.course.register, { name: "Engenharia" });
    expect(apiClientMock.patch).toHaveBeenCalledWith(`${ROUTES.course.update}course-1`, { name: "Engenharia Civil" });
    expect(apiClientMock.delete).toHaveBeenCalledWith(`${ROUTES.course.delete}course-1`);
  });

  it("WEB-07 SSR getAll and getById return the response", async () => {
    ssrClientMock.get.mockResolvedValue(RESPONSE);

    await expect(CourseSSRService.getAll({ name: "Computação" })).resolves.toBe(RESPONSE);
    await expect(CourseSSRService.getById("course-1")).resolves.toBe(RESPONSE);

    expect(ssrClientMock.get).toHaveBeenNthCalledWith(1, ROUTES.course.getAll, { params: { name: "Computação" } });
    expect(ssrClientMock.get).toHaveBeenNthCalledWith(2, `${ROUTES.course.getById}course-1`);
  });
});

describe("student services", () => {
  it("WEB-06 register posts the student with the course id", async () => {
    const dto = { name: "Ana", email: "ana@unidash.com", matriculation: "2024000001", type: "incomingStudent" } as const;

    await StudentCSService.register("course-1", dto as never);

    expect(apiClientMock.post).toHaveBeenCalledWith(ROUTES.student.register, { ...dto, courseId: "course-1" });
  });

  it("WEB-06 update patches name, matriculation and type; delete and getBySession hit their routes", async () => {
    apiClientMock.get.mockResolvedValue({ student: STUDENT });

    await StudentCSService.update("student-1", { name: "Ana", matriculation: "2024000001", type: "regularStudent" } as never);
    await StudentCSService.delete("student-1");
    await expect(StudentCSService.getBySession()).resolves.toEqual({ student: STUDENT });

    expect(apiClientMock.patch).toHaveBeenCalledWith(`${ROUTES.student.update}student-1`, {
      name: "Ana",
      matriculation: "2024000001",
      type: "regularStudent",
    });
    expect(apiClientMock.delete).toHaveBeenCalledWith(`${ROUTES.student.delete}student-1`);
    expect(apiClientMock.get).toHaveBeenCalledWith(ROUTES.student.getBySession);
  });

  it("WEB-06 uploadIncomingStudentsPdf uploads the form data with the progress callback", async () => {
    const formData = new FormData();
    const onProgress = vi.fn();

    await StudentCSService.uploadIncomingStudentsPdf(formData, onProgress);

    expect(apiClientMock.upload).toHaveBeenCalledWith(ROUTES.student.uploadIncomingStudentsPdf, formData, onProgress);
  });

  it("WEB-07 SSR getById and getStudentsByCourse return the response", async () => {
    ssrClientMock.get.mockResolvedValue(RESPONSE);

    await expect(StudentSSRService.getById("student-1")).resolves.toBe(RESPONSE);
    await expect(StudentSSRService.getStudentsByCourse("course-1", { page: 3 })).resolves.toBe(RESPONSE);
    await expect(StudentSSRService.getBySession()).resolves.toBe(RESPONSE);

    expect(ssrClientMock.get).toHaveBeenNthCalledWith(1, `${ROUTES.student.getById}student-1`);
    expect(ssrClientMock.get).toHaveBeenNthCalledWith(2, `${ROUTES.student.getByCourse}course-1`, { params: { page: 3 } });
  });

  it("WEB-07 SSR getById and getStudentsByCourse redirect to the dashboard on null", async () => {
    ssrClientMock.get.mockResolvedValue(null);

    await expect(StudentSSRService.getById("student-1")).rejects.toThrow("NEXT_REDIRECT");
    await expect(StudentSSRService.getStudentsByCourse("course-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledTimes(2);
    expect(redirectMock).toHaveBeenCalledWith(APP_ROUTES.private.dashboard);
  });

  it("WEB-08 student params builder keeps only the pagination values given", () => {
    expect(new StudentParamsBuilder().applyPagination({ page: 2, itemsPerPage: 5 }).build()).toEqual({ page: 2, itemsPerPage: 5 });
    expect(new StudentParamsBuilder().applyPagination(undefined).build()).toEqual({});
  });
});

describe("teacher services", () => {
  it("WEB-06 register posts name, e-mail and password without the confirmation", async () => {
    await TeacherCSService.register({
      name: "João",
      email: "joao@unidash.com",
      password: "secret-123",
      passwordConfirmation: "secret-123",
    });

    expect(apiClientMock.post).toHaveBeenCalledWith(ROUTES.teacher.register, {
      name: "João",
      email: "joao@unidash.com",
      password: "secret-123",
    });
  });

  it("WEB-06 updateForAdmin, delete and getBySession hit their routes", async () => {
    apiClientMock.get.mockResolvedValue({ teacher: TEACHER });

    await TeacherCSService.updateForAdmin("teacher-1", { name: "João", isActive: false });
    await TeacherCSService.delete("teacher-1");
    await expect(TeacherCSService.getBySession()).resolves.toEqual({ teacher: TEACHER });

    expect(apiClientMock.patch).toHaveBeenCalledWith(`${ROUTES.teacher.updateForAdmin}teacher-1`, { name: "João", isActive: false });
    expect(apiClientMock.delete).toHaveBeenCalledWith(`${ROUTES.teacher.delete}teacher-1`);
  });

  it("WEB-06 getAllOutsideCourse sends pagination and filters for the course", async () => {
    apiClientMock.get.mockResolvedValue(RESPONSE);

    await expect(
      TeacherCSService.getAllOutsideCourse("course-1", { page: 1, itemsPerPage: 20 }, { name: "Jo" })
    ).resolves.toBe(RESPONSE);

    expect(apiClientMock.get).toHaveBeenCalledWith(`${ROUTES.teacher.getAllOutsideOfCourse}course-1`, {
      params: { page: 1, itemsPerPage: 20, name: "Jo" },
    });
  });

  it("WEB-07 SSR getAll and getById return the response and redirect on null", async () => {
    ssrClientMock.get.mockResolvedValueOnce(RESPONSE).mockResolvedValueOnce(RESPONSE).mockResolvedValueOnce(RESPONSE);

    await expect(TeacherSSRService.getAll({ page: 2 }, { isActive: true })).resolves.toBe(RESPONSE);
    await expect(TeacherSSRService.getById("teacher-1")).resolves.toBe(RESPONSE);
    await expect(TeacherSSRService.getBySession()).resolves.toBe(RESPONSE);
    expect(ssrClientMock.get).toHaveBeenNthCalledWith(1, ROUTES.teacher.getAll, { params: { page: 2, isActive: true } });
    expect(ssrClientMock.get).toHaveBeenNthCalledWith(2, `${ROUTES.teacher.getById}teacher-1`);

    ssrClientMock.get.mockResolvedValue(null);
    await expect(TeacherSSRService.getAll()).rejects.toThrow("NEXT_REDIRECT");
    await expect(TeacherSSRService.getById("teacher-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith(APP_ROUTES.private.dashboard);
  });

  it("WEB-08 teacher params builder keeps isActive false and drops blank name and e-mail", () => {
    expect(
      new TeacherParamsBuilder().applyPagination({ page: 1 }).applyFilters({ isActive: false, name: "  ", email: "" }).build()
    ).toEqual({ page: 1, isActive: false });
    expect(
      new TeacherParamsBuilder().applyPagination(undefined).applyFilters({ name: "Ana", email: "ana@x.com" }).build()
    ).toEqual({ name: "Ana", email: "ana@x.com" });
  });
});

describe("teacher course services", () => {
  it("WEB-06 setTeacherCourse patches the validated assignment", async () => {
    const dto = { courseId: UUID_A, teacherId: UUID_B, teacherRole: "courseManagerTeacher" } as const;

    await TeacherCourseCSService.setTeacherCourse(dto);

    expect(apiClientMock.patch).toHaveBeenCalledWith(ROUTES.teacherCourse.set, dto);
  });

  it("WEB-06 setTeacherCourse rejects an invalid assignment without calling the API", async () => {
    await expect(
      TeacherCourseCSService.setTeacherCourse({ courseId: "x", teacherId: UUID_B, teacherRole: "courseManagerTeacher" })
    ).rejects.toThrow();
    expect(apiClientMock.patch).not.toHaveBeenCalled();
  });

  it("WEB-06 delete deletes the teacher course; SSR getAllByCourse sends the pagination", async () => {
    ssrClientMock.get.mockResolvedValue(RESPONSE);

    await TeacherCourseCSService.delete("tc-1");
    await expect(TeacherCoursesSSRService.getAllByCourse("course-1", { page: 4 })).resolves.toBe(RESPONSE);

    expect(apiClientMock.delete).toHaveBeenCalledWith(`${ROUTES.teacherCourse.delete}tc-1`);
    expect(ssrClientMock.get).toHaveBeenCalledWith(`${ROUTES.teacherCourse.getAllByCourse}course-1`, { params: { page: 4 } });
  });
});

describe("student incoming data services", () => {
  it("WEB-06 getAll sends pagination and filters; checkIncomingStudentResponded gets its route", async () => {
    apiClientMock.get.mockResolvedValue(RESPONSE);

    await expect(StudentIncomingDataCSService.getAll("course-1", { page: 2 }, { year: "2024" })).resolves.toBe(RESPONSE);
    await expect(StudentIncomingDataCSService.checkIncomingStudentResponded()).resolves.toBe(RESPONSE);

    expect(apiClientMock.get).toHaveBeenNthCalledWith(1, `${ROUTES.studentIncomingData.getAll}course-1`, {
      params: { page: 2, year: "2024" },
    });
    expect(apiClientMock.get).toHaveBeenNthCalledWith(2, ROUTES.studentIncomingData.checkResponded);
  });

  it("WEB-06 register posts every DTO field", async () => {
    const dto = sampleOf(registerStudentIncomingDataDtoSchema);

    await StudentIncomingDataCSService.register(dto as never);

    expect(apiClientMock.post).toHaveBeenCalledWith(ROUTES.studentIncomingData.register, dto);
  });

  it("WEB-06 registerFromEmail posts every DTO field to the token route", async () => {
    const dto = sampleOf(registerStudentIncomingFromEmailDataDtoSchema);

    await StudentIncomingDataCSService.registerFromEmail("incoming-token", dto as never);

    expect(apiClientMock.post).toHaveBeenCalledWith(`${ROUTES.studentIncomingData.registerFromEmail}incoming-token`, dto);
  });

  it("WEB-06 delete deletes the record route", async () => {
    await StudentIncomingDataCSService.delete("record-1");

    expect(apiClientMock.delete).toHaveBeenCalledWith(`${ROUTES.studentIncomingData.delete}record-1`);
  });

  it("WEB-07 SSR getAll returns the response and redirects to the dashboard on null", async () => {
    ssrClientMock.get.mockResolvedValueOnce(RESPONSE).mockResolvedValueOnce(null);

    await expect(StudentIncomingDataSSRService.getAll("course-1")).resolves.toBe(RESPONSE);
    await expect(StudentIncomingDataSSRService.getAll("course-1")).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith(APP_ROUTES.private.dashboard);
  });
});

describe("indicators services", () => {
  const METHODS = [
    ["getCoordinationIndicators", ROUTES.indicators.getCoordinationIndicators],
    ["getCourseIndicators", ROUTES.indicators.getCourseIndicators],
    ["getCompletionWorkIndicators", ROUTES.indicators.getCompletionWorkIndicators],
    ["getActivitiesIndicators", ROUTES.indicators.getActivitiesIndicators],
    ["getInternshipIndicators", ROUTES.indicators.getInternshipIndicators],
    ["getTeacherProductionsIndicators", ROUTES.indicators.getTeacherProductionsIndicators],
    ["getStudentIncomingIndicators", ROUTES.indicators.getStudentIncomingIndicators],
  ] as const;

  it.each(METHODS)("WEB-06 %s gets its course route with the period filters", async (method, route) => {
    apiClientMock.get.mockResolvedValue(RESPONSE);

    await expect(
      IndicatorsCSService[method]("course-1", { yearFrom: "2020", yearTo: "2024", semester: "first" })
    ).resolves.toBe(RESPONSE);

    expect(apiClientMock.get).toHaveBeenCalledWith(`${route}course-1`, {
      params: { yearFrom: "2020", yearTo: "2024", semester: "first" },
    });
  });

  it("WEB-08 indicators params builder omits null filters", () => {
    expect(new IndicatorsParamsBuilder().applyFilters({ yearFrom: null, yearTo: null, semester: null }).build()).toEqual({});
  });

  it("WEB-08 indicators params builder rejects a year after the current one", () => {
    expect(() =>
      new IndicatorsParamsBuilder().applyFilters({ yearFrom: "3000", yearTo: null, semester: null })
    ).toThrow();
  });
});
