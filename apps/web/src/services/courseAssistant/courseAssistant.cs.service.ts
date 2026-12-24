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
    let partial: CourseAssistantAnswer | undefined;
    let answer: CourseAssistantAnswer | undefined;

    const stream = apiClient.postStream<CourseAssistantEvent>(
      `${UNIDASH_API_ROUTES.courseAssistant.ask}${courseId}/questions`,
      askCourseAssistantDto,
      {
        signal,
        onEvent: (event) => {
          if (event.type === "answer") {
            answer = event.answer;
            return;
          }

          partial =
            event.type === "facts"
              ? event.answer
              : partial && { ...partial, text: event.text };

          if (partial) {
            onProgress?.(partial);
          }
        },
      }
    );

    // Conexão perdida depois dos fatos: eles continuam valendo, sem o texto.
    const failure = await stream.then(
      () => new Error("A resposta do assistente foi interrompida."),
      (error: unknown) => error
    );

    if (answer) {
      return answer;
    }

    if (partial && !signal?.aborted) {
      return { ...partial, text: null };
    }

    throw failure;
  }
}
