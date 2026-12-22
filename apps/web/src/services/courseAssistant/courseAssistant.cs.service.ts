import { AskCourseAssistantDto } from "@repo/shared/dtos/courseAssistant.dto";
import {
  CourseAssistantAnswer,
  CourseAssistantEvent,
} from "@repo/shared/responses/courseAssistant.response";
import { apiClient } from "@unidash/lib/apiClient";
import { UNIDASH_API_ROUTES } from "@unidash/routes/unidashApi.routes";

interface AskOptions {
  signal?: AbortSignal;
  /** Recebe a resposta parcial a cada pedaço que chega. */
  onProgress?: (answer: CourseAssistantAnswer) => void;
}

export class CourseAssistantCSService {
  static async ask(
    courseId: string,
    askCourseAssistantDto: AskCourseAssistantDto,
    { signal, onProgress }: AskOptions = {}
  ): Promise<CourseAssistantAnswer> {
    let answer: CourseAssistantAnswer | undefined;

    await apiClient.postStream<CourseAssistantEvent>(
      `${UNIDASH_API_ROUTES.courseAssistant.ask}${courseId}/questions`,
      askCourseAssistantDto,
      {
        signal,
        onEvent: (event) => {
          if (event.type === "facts") {
            onProgress?.(event.answer);
          }

          if (event.type === "answer") {
            answer = event.answer;
          }
        },
      }
    );

    if (!answer) {
      throw new Error("A resposta do assistente foi interrompida.");
    }

    return answer;
  }
}
