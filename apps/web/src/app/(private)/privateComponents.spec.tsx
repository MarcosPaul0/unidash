import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  paramsMock,
  pathnameMock,
  routerMock,
  searchParamsMock,
  resetUiMocks,
} from "@unidash/test/uiMocks";
import { makeCourse, makeTeacherCourse, resetStores, signIn } from "@unidash/test/session";
import { TooltipProvider } from "@unidash/components/Tooltip";
import { SidebarProvider } from "@unidash/components/Sidebar/sidebar.context";
import { COOKIES, Cookies } from "@unidash/lib/cookies";
import { JwtDecode } from "@unidash/lib/jwtDecode";
import { AuthCSService } from "@unidash/services/auth/auth.cs.service";
import { CourseCSService } from "@unidash/services/course/course.cs.service";
import { useAuthStore } from "@unidash/store/auth.store";
import { useCourseStore } from "@unidash/store/course.store";
import { CourseSelect } from "./_components/CourseSelect";
import { HeaderSession } from "./_components/HeaderSession";
import { IndicatorsFilterForm } from "./_components/IndicatorsFilterForm";
import { NavButton } from "./_components/NavButton";
import { Session } from "./_components/Session";
import { SidebarIndicatorsCollapsible } from "./_components/SidebarIndicatorsCollapsible";
import { SidebarLink } from "./_components/SidebarLink";
import { SidebarMenu } from "./_components/SidebarMenu";
import { SidebarSession } from "./_components/SidebarSession";
import { SidebarSignOutButton } from "./_components/SidebarSignOutButton";
import { SidebarStudentsLink } from "./_components/SidebarStudentsLink";
import { TablePagination } from "./_components/TablePagination";
import { Toolbar } from "./_components/Toolbar";
import { UserMenu } from "./_components/UserMenu";

vi.mock("next/navigation", async () => (await import("@unidash/test/uiMocks")).nextNavigationModule);

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  };
}

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <TooltipProvider>{children}</TooltipProvider>
    </SidebarProvider>
  );
}

const linkHrefs = () => screen.queryAllByRole("link").map((link) => link.getAttribute("href"));

beforeEach(() => {
  resetUiMocks();
  resetStores();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.stubGlobal("localStorage", memoryStorage());
});

describe("sidebar session", () => {
  it("WEB-24 shows the admin every management link", () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
    render(<SidebarSession />, { wrapper: Providers });

    expect(linkHrefs()).toEqual(
      expect.arrayContaining(["/dashboard", "/course/list", "/teacher/list", "/student/list/course-1"])
    );
    expect(screen.getByText("Dados do Curso")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("WEB-24 shows a student only the dashboard", () => {
    signIn("student", { activeCourse: makeCourse({ id: "course-1" }) });
    render(<SidebarSession />, { wrapper: Providers });

    expect(linkHrefs()).toEqual(["/dashboard"]);
    expect(screen.queryByText("Dados do Curso")).not.toBeInTheDocument();
  });

  it("WEB-24 shows a course manager the students link but not courses or teachers", () => {
    signIn("teacher", {
      activeCourse: makeCourse({ id: "course-1" }),
      teacherCourses: [makeTeacherCourse("course-1", "courseManagerTeacher")],
    });
    render(<SidebarSession />, { wrapper: Providers });

    const hrefs = linkHrefs();
    expect(hrefs).toContain("/student/list/course-1");
    expect(hrefs).not.toContain("/course/list");
    expect(hrefs).not.toContain("/teacher/list");
  });

  it.each(["admin", "teacher", "student"] as const)(
    "ASWG-06 has no assistant link for a logged %s",
    (role) => {
      signIn(role);
      render(<SidebarSession />, { wrapper: Providers });

      expect(screen.queryByRole("link", { name: "Assistente" })).not.toBeInTheDocument();
      expect(linkHrefs()).not.toContain("/assistant");
    }
  );

  it("WEB-24 signs the user out, clearing cookies and session, and goes to login", async () => {
    signIn("admin");
    const remove = vi.spyOn(Cookies, "remove").mockResolvedValue();
    render(<SidebarSignOutButton />);

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(remove).toHaveBeenCalledWith(COOKIES.refreshToken);
    expect(remove).toHaveBeenCalledWith(COOKIES.token);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(routerMock.push).toHaveBeenCalledWith("/login");
  });

  it("WEB-24 still goes to login when clearing the session fails", async () => {
    signIn("admin");
    vi.spyOn(Cookies, "remove").mockImplementation(() => {
      throw new Error("cookie");
    });
    render(<SidebarSignOutButton />);

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(routerMock.push).toHaveBeenCalledWith("/login");
  });
});

describe("sidebar links", () => {
  it("WEB-24 marks the link of the current section as selected", () => {
    pathnameMock.current = "/course/list";
    render(
      <>
        <SidebarLink text="Cursos" href="/course/list" />
        <SidebarLink text="Docentes" href="/teacher/list" />
      </>
    );

    expect(screen.getByRole("link", { name: "Cursos" }).className).not.toEqual(
      screen.getByRole("link", { name: "Docentes" }).className
    );
  });

  it("WEB-24 disables the students link until a course is selected", () => {
    signIn("admin");
    const { rerender } = render(<SidebarStudentsLink />, { wrapper: Providers });
    expect(screen.getByRole("link", { name: "Alunos" })).toHaveAttribute("href", "/student/list");

    useCourseStore.setState({ activeCourse: makeCourse({ id: "course-4" }) });
    rerender(<SidebarStudentsLink />);
    expect(screen.getByRole("link", { name: "Alunos" })).toHaveAttribute("href", "/student/list/course-4");
  });

  it("WEB-24 shows each manager only the course data links of their role", async () => {
    signIn("teacher", {
      activeCourse: makeCourse({ id: "course-1" }),
      teacherCourses: [makeTeacherCourse("course-1", "internshipManagerTeacher")],
    });
    render(<SidebarIndicatorsCollapsible />, { wrapper: Providers });

    await userEvent.click(screen.getByText("Dados do Curso"));

    const hrefs = linkHrefs();
    expect(hrefs).toContain("/courseInternshipData/list/course-1");
    expect(hrefs).toContain("/teacherSupervisedCompletionWorkData/list/course-1");
    expect(hrefs).toContain("/teacherTechnicalScientificProductionsData/list");
    expect(hrefs).not.toContain("/courseStudentsData/list/course-1");
    expect(hrefs).not.toContain("/courseCompletionWorkData/list/course-1");
  });

  it("WEB-24 shows the admin every course data link but none of the teacher's own records", async () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
    render(<SidebarIndicatorsCollapsible />, { wrapper: Providers });

    await userEvent.click(screen.getByText("Dados do Curso"));

    const hrefs = linkHrefs();
    for (const resource of [
      "courseStudentsData",
      "courseActiveStudentsData",
      "courseDepartureData",
      "courseRegistrationLockData",
      "courseCoordinationData",
      "studentIncomingData",
      "courseTeacherWorkloadData",
      "courseExtensionActivitiesData",
      "courseTeachingComplementaryActivitiesData",
      "courseSearchComplementaryActivitiesData",
      "courseExtensionComplementaryActivitiesData",
      "courseInternshipData",
      "courseCompletionWorkData",
    ]) {
      expect(hrefs).toContain(`/${resource}/list/course-1`);
    }
    expect(hrefs).not.toContain("/teacherTechnicalScientificProductionsData/list");
  });

  it("WEB-24 opens the mobile sidebar from the menu button only on mobile", async () => {
    vi.stubGlobal("innerWidth", 1280);
    const { unmount } = render(<SidebarMenu />, { wrapper: Providers });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    unmount();

    vi.stubGlobal("innerWidth", 500);
    render(
      <>
        <SidebarMenu />
        <SidebarSession />
      </>,
      { wrapper: Providers }
    );
    const [menuButton] = await screen.findAllByRole("button");
    await userEvent.click(menuButton!);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("WEB-24 scrolls to the section of the nav button and ignores a missing section", async () => {
    render(
      <>
        <section id="indicadores">Indicadores</section>
        <NavButton sectionId="indicadores">Ir</NavButton>
        <NavButton sectionId="inexistente">Nada</NavButton>
      </>
    );
    const scroll = vi.spyOn(document.getElementById("indicadores")!, "scrollIntoView");

    await userEvent.click(screen.getByRole("button", { name: "Ir" }));
    await userEvent.click(screen.getByRole("button", { name: "Nada" }));

    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
  });
});

describe("session loading", () => {
  it("WEB-24 loads the session of the role in the token", async () => {
    vi.spyOn(Cookies, "get").mockResolvedValue("token");
    vi.spyOn(JwtDecode, "decode").mockReturnValue({ userRole: "teacher" } as never);
    const getSession = vi.spyOn(AuthCSService, "getSessionByRole").mockResolvedValue({
      session: { id: "user-9", name: "Ana", email: "ana@unifei.edu.br", role: "teacher" },
      teacherCourses: [makeTeacherCourse("course-1", "normalTeacher")],
    } as never);
    render(<Session />);

    await waitFor(() => expect(useAuthStore.getState().session?.name).toBe("Ana"));
    expect(getSession).toHaveBeenCalledWith("teacher");
    expect(useAuthStore.getState().teacherCourses).toHaveLength(1);
  });

  it.each([
    ["there is no token", null, null],
    ["the token cannot be decoded", "token", null],
  ])("WEB-24 clears the session when %s", async (_case, token, decoded) => {
    signIn("admin");
    vi.spyOn(Cookies, "get").mockResolvedValue(token);
    vi.spyOn(JwtDecode, "decode").mockReturnValue(decoded);
    const getSession = vi.spyOn(AuthCSService, "getSessionByRole");
    render(<Session />);

    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(false));
    expect(getSession).not.toHaveBeenCalled();
  });

  it("WEB-22 shows the user's name, initials and role label, or a skeleton without a session", () => {
    const { container, rerender } = render(<UserMenu />);
    expect(container.querySelector("[data-slot=skeleton]")).toBeInTheDocument();

    signIn("teacher");
    rerender(<UserMenu />);
    expect(screen.getByText("Maria Souza")).toBeInTheDocument();
    expect(screen.getByText("MS")).toBeInTheDocument();
    expect(screen.getByText("Docente")).toBeInTheDocument();
  });

  it("WEB-24 renders the header with the course select and user menu", async () => {
    signIn("admin");
    vi.spyOn(CourseCSService, "getAll").mockResolvedValue({ courses: [] } as never);
    render(<HeaderSession />, { wrapper: Providers });

    expect(await screen.findByText("Selecione um curso")).toBeInTheDocument();
    expect(screen.getByText("Administrador")).toBeInTheDocument();
  });
});

describe("course select", () => {
  const courses = [makeCourse({ id: "course-1", name: "Física" }), makeCourse({ id: "course-2", name: "Química" })];

  it("WEB-24 loads the courses and selects the only one", async () => {
    vi.spyOn(CourseCSService, "getAll").mockResolvedValue({ courses: courses.slice(0, 1) } as never);
    render(<CourseSelect type="authenticated" />);

    await waitFor(() => expect(useCourseStore.getState().activeCourse?.id).toBe("course-1"));
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("WEB-24 loads the guest courses and restores the last selected one", async () => {
    localStorage.setItem("unidash_lastActiveCourseId", "course-2");
    const guest = vi.spyOn(CourseCSService, "getAllForGuest").mockResolvedValue({ courses } as never);
    render(<CourseSelect type="guest" />);

    await waitFor(() => expect(useCourseStore.getState().activeCourse?.id).toBe("course-2"));
    expect(guest).toHaveBeenCalled();
  });

  it("WEB-24 forgets a last selected course that no longer exists", async () => {
    localStorage.setItem("unidash_lastActiveCourseId", "course-9");
    vi.spyOn(CourseCSService, "getAll").mockResolvedValue({ courses } as never);
    render(<CourseSelect type="authenticated" />);

    await waitFor(() => expect(useCourseStore.getState().courses).toHaveLength(2));
    await waitFor(() => expect(localStorage.getItem("unidash_lastActiveCourseId")).toBeNull());
    expect(useCourseStore.getState().activeCourse).toBeNull();
  });

  it("WEB-24 switches the course, remembers it and swaps it in the current route", async () => {
    paramsMock.current = { courseId: "course-1" };
    pathnameMock.current = "/courseStudentsData/list/course-1";
    vi.spyOn(CourseCSService, "getAll").mockResolvedValue({ courses } as never);
    render(<CourseSelect type="authenticated" />);

    await waitFor(() => expect(screen.getByRole("combobox")).toBeEnabled());
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Química" }));

    expect(useCourseStore.getState().activeCourse?.id).toBe("course-2");
    expect(localStorage.getItem("unidash_lastActiveCourseId")).toBe("course-2");
    expect(routerMock.replace).toHaveBeenCalledWith("/courseStudentsData/list/course-2");
  });

  it("WEB-24 does not change the route when it has no course", async () => {
    vi.spyOn(CourseCSService, "getAll").mockResolvedValue({ courses } as never);
    render(<CourseSelect type="authenticated" />);

    await waitFor(() => expect(screen.getByRole("combobox")).toBeEnabled());
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Física" }));

    expect(useCourseStore.getState().activeCourse?.id).toBe("course-1");
    expect(routerMock.replace).not.toHaveBeenCalled();
  });
});

describe("toolbar, filters and pagination", () => {
  it("WEB-24 shows the breadcrumb with course links, the add link and the filter toggle", async () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
    render(
      <Toolbar
        breadcrumbPage="Novo registro"
        breadcrumbItems={[
          { label: "Alunos", link: "/courseStudentsData/list", fromCourse: true },
          { label: "Dashboard", link: "/dashboard" },
        ]}
        addLink={{ label: "Adicionar", link: "/courseStudentsData/register" }}
        filterForm={<p>formulário de filtro</p>}
      />
    );

    expect(screen.getByRole("link", { name: "Alunos" })).toHaveAttribute("href", "/courseStudentsData/list/course-1");
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByText("Novo registro")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Adicionar" })).toHaveAttribute("href", "/courseStudentsData/register");
    expect(screen.queryByText("formulário de filtro")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Filtro" }));
    expect(screen.getByText("formulário de filtro")).toBeInTheDocument();
  });

  it("WEB-24 shows no breadcrumb, add link or filter when none is given", () => {
    render(<Toolbar>conteúdo</Toolbar>);

    expect(screen.getByText("conteúdo")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("WEB-24 writes the chosen year and semester to the URL and clears them", async () => {
    searchParamsMock.current = new URLSearchParams("page=2");
    render(<IndicatorsFilterForm />);

    const [yearSelect, semesterSelect] = screen.getAllByRole("combobox");
    await userEvent.click(yearSelect!);
    await userEvent.click(await screen.findByRole("option", { name: "2023" }));
    expect(routerMock.replace).toHaveBeenLastCalledWith("?page=2&year=2023");

    await userEvent.click(semesterSelect!);
    await userEvent.click(await screen.findByRole("option", { name: "Segundo semestre" }));
    expect(routerMock.replace).toHaveBeenLastCalledWith("?page=2&semester=second");

    const buttons = screen.getAllByRole("button");
    await userEvent.click(buttons.at(-1)!);
    expect(routerMock.replace).toHaveBeenLastCalledWith("?", { scroll: false });
  });

  it("WEB-24 shows the selected filters from the URL", () => {
    searchParamsMock.current = new URLSearchParams("year=2024&semester=first");
    render(<IndicatorsFilterForm />);

    const [yearSelect, semesterSelect] = screen.getAllByRole("combobox");
    expect(yearSelect).toHaveTextContent("2024");
    expect(semesterSelect).toHaveTextContent("Primeiro semestre");
  });

  it("WEB-22 hides the pagination when there is a single page", () => {
    const { container } = render(<TablePagination totalPages={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("WEB-24 links to the neighbour pages and disables the ends", () => {
    searchParamsMock.current = new URLSearchParams("page=3");
    render(<TablePagination totalPages={3} />);

    const nav = screen.getByRole("navigation");
    expect(within(nav).getByText("3")).toBeInTheDocument();
    const [previous, next] = within(nav).getAllByRole("link");
    expect(previous).toHaveAttribute("href", "?page=2");
    expect(previous).toHaveAttribute("aria-disabled", "false");
    expect(next).toHaveAttribute("href", "?page=4");
    expect(next).toHaveAttribute("aria-disabled", "true");
  });

  it("WEB-24 starts on page 1 without a page in the URL", () => {
    render(<TablePagination totalPages={2} />);

    const [previous, next] = screen.getAllByRole("link");
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveAttribute("href", "?page=2");
  });
});
