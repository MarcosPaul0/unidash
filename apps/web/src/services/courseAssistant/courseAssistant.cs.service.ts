import { AskCourseAssistantDto } from "@repo/shared/dtos/courseAssistant.dto";
import { CourseAssistantAnswer } from "@repo/shared/responses/courseAssistant.response";
import { apiClient } from "@unidash/lib/apiClient";
import { UNIDASH_API_ROUTES } from "@unidash/routes/unidashApi.routes";

export class CourseAssistantCSService {
  static async ask(
    courseId: string,
    askCourseAssistantDto: AskCourseAssistantDto
  ): Promise<CourseAssistantAnswer> {
    return apiClient.post<CourseAssistantAnswer>(
      `${UNIDASH_API_ROUTES.courseAssistant.ask}${courseId}/questions`,
      askCourseAssistantDto
    );
  }
}
