import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { makeCourse, resetStores, signIn } from "@unidash/test/session";
import { IndicatorsCSService } from "@unidash/services/indicators/indicators.cs.service";

import { ActivitiesContent } from "./dashboard/_contents/ActivitiesContent/index";
import { ConclusionContent } from "./dashboard/_contents/ConclusionContent/inidex";
import { CoordinationContent } from "./dashboard/_contents/CoordinationContent/index";
import { CourseContent } from "./dashboard/_contents/CourseContent/index";
import { IngressContent } from "./dashboard/_contents/IngressContent/index";
import { InternshipsContent } from "./dashboard/_contents/InternshipsContent/index";
import { ProductionsContent } from "./dashboard/_contents/ProductionsContent/index";

vi.mock("./dashboard/_charts/activities/ActiviteiesSkeletons", async () => (await import("@unidash/test/chartStubs")).chartStub("ActivitiesSkeletons"));
vi.mock("./dashboard/_charts/activities/ActivitiesIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("ActivitiesIndicators"));
vi.mock("./dashboard/_charts/courseCompletionWork/CompletionWorkSkeletons", async () => (await import("@unidash/test/chartStubs")).chartStub("CompletionWorkSkeletons"));
vi.mock("./dashboard/_charts/courseCompletionWork/CompletionWorkIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("CompletionWorkIndicators"));
vi.mock("./dashboard/_charts/coordination/CoordinationSkeletons", async () => (await import("@unidash/test/chartStubs")).chartStub("CoordinationSkeletons"));
vi.mock("./dashboard/_charts/coordination/CoordinationIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("CoordinationIndicators"));
vi.mock("./dashboard/_charts/course/CourseSkeletons", async () => (await import("@unidash/test/chartStubs")).chartStub("CourseSkeletons"));
vi.mock("./dashboard/_charts/course/CourseIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("CourseIndicators"));
vi.mock("./dashboard/_charts/ingress/StudentIncomingSkeletons", async () => (await import("@unidash/test/chartStubs")).chartStub("StudentIncomingSkeletons"));
vi.mock("./dashboard/_charts/ingress/StudentIncomingIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("StudentIncomingIndicators"));
vi.mock("./dashboard/_charts/internships/InternshipSkeletons", async () => (await import("@unidash/test/chartStubs")).chartStub("InternshipSkeletons"));
vi.mock("./dashboard/_charts/internships/InternshipIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("InternshipIndicators"));
vi.mock("./dashboard/_charts/teachersProductions/TeacherProductionsSkeleton", async () => (await import("@unidash/test/chartStubs")).chartStub("TeacherProductionsSkeletons"));
vi.mock("./dashboard/_charts/teachersProductions/TeacherProductionsIndicators", async () => (await import("@unidash/test/chartStubs")).chartStub("TeacherProductionsIndicators"));

type Fetcher = (...args: unknown[]) => Promise<unknown>;

const CONTENTS: { name: string; Content: ComponentType; method: string; skeleton: string; charts: string }[] = [
  { name: "ActivitiesContent", Content: ActivitiesContent, method: "getActivitiesIndicators", skeleton: "ActivitiesSkeletons", charts: "ActivitiesIndicators" },
  { name: "ConclusionContent", Content: ConclusionContent, method: "getCompletionWorkIndicators", skeleton: "CompletionWorkSkeletons", charts: "CompletionWorkIndicators" },
  { name: "CoordinationContent", Content: CoordinationContent, method: "getCoordinationIndicators", skeleton: "CoordinationSkeletons", charts: "CoordinationIndicators" },
  { name: "CourseContent", Content: CourseContent, method: "getCourseIndicators", skeleton: "CourseSkeletons", charts: "CourseIndicators" },
  { name: "IngressContent", Content: IngressContent, method: "getStudentIncomingIndicators", skeleton: "StudentIncomingSkeletons", charts: "StudentIncomingIndicators" },
  { name: "InternshipsContent", Content: InternshipsContent, method: "getInternshipIndicators", skeleton: "InternshipSkeletons", charts: "InternshipIndicators" },
  { name: "ProductionsContent", Content: ProductionsContent, method: "getTeacherProductionsIndicators", skeleton: "TeacherProductionsSkeletons", charts: "TeacherProductionsIndicators" },
];

const spyOnFetch = (method: string) =>
  vi.spyOn(IndicatorsCSService as unknown as Record<string, Fetcher>, method);

beforeEach(() => {
  resetStores();
  vi.restoreAllMocks();
});

describe.each(CONTENTS)("$name", ({ Content, method, skeleton, charts }) => {
  it("WEB-23 shows its skeleton while the indicators load", () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
    spyOnFetch(method).mockReturnValue(new Promise(() => {}));
    render(<Content />);

    expect(screen.getByTestId(skeleton)).toBeInTheDocument();
    expect(screen.queryByTestId(charts)).not.toBeInTheDocument();
  });

  it("WEB-23 shows the no-courses card when no course exists", async () => {
    signIn("admin", { courses: [] });
    const fetch = spyOnFetch(method);
    render(<Content />);

    expect(await screen.findByText("Nenhum curso cadastrado")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("WEB-23 asks to select a course when none is selected", async () => {
    signIn("admin", { courses: [makeCourse()], activeCourse: null });
    const fetch = spyOnFetch(method);
    render(<Content />);

    expect(await screen.findByText("👆 Selecione um curso")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("WEB-23 hands the active course's indicators to its charts", async () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
    const fetch = spyOnFetch(method).mockResolvedValue({ total: 42 });
    render(<Content />);

    const chartsElement = await screen.findByTestId(charts);
    expect(JSON.parse(chartsElement.dataset.indicators!)).toEqual({ total: 42 });
    expect(fetch).toHaveBeenCalledWith("course-1", expect.anything());
  });

  it("WEB-23 shows the empty-indicators card when the course has no indicators", async () => {
    signIn("admin", { activeCourse: makeCourse({ id: "course-1" }) });
    spyOnFetch(method).mockRejectedValue(new Error("boom"));
    render(<Content />);

    expect(await screen.findByText("Não possui dados")).toBeInTheDocument();
    expect(screen.queryByTestId(charts)).not.toBeInTheDocument();
  });
});
