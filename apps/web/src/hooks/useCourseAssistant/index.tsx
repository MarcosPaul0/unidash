import { zodResolver } from "@hookform/resolvers/zod";
import {
  AskCourseAssistantDto,
  askCourseAssistantDtoSchema,
} from "@repo/shared/dtos/courseAssistant.dto";
import { CourseAssistantAnswer } from "@repo/shared/responses/courseAssistant.response";
import { ExceptionHandler } from "@unidash/api/errors/exception.handler";
import {
  COURSE_ASSISTANT_ERROR_MESSAGES,
  NO_TEXT_MESSAGE,
} from "@unidash/api/messages/courseAssistant.message";
import { CourseAssistantCSService } from "@unidash/services/courseAssistant/courseAssistant.cs.service";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

export interface Exchange {
  question: string;
  /** null até a primeira parte da resposta chegar. */
  answer: CourseAssistantAnswer | null;
  isWriting: boolean;
}

export type CourseAssistant = ReturnType<typeof useCourseAssistant>;

/** A conversa com o assistente. Vive enquanto o curso e quem a usa forem os mesmos. */
export function useCourseAssistant(courseId?: string) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  // O isSubmitting do formulário não serve: ele acaba com qualquer envio, até o cancelado.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const pendingRequest = useRef<AbortController>(null);

  const formMethods = useForm<AskCourseAssistantDto>({
    resolver: zodResolver(askCourseAssistantDtoSchema),
    defaultValues: { question: "" },
  });

  const { handleSubmit, setValue, reset } = formMethods;

  // As respostas são de um curso só: ao trocar ou sair, a conversa acaba.
  useEffect(
    () => () => {
      pendingRequest.current?.abort();
      setIsSubmitting(false);
      setExchanges([]);
      setErrorMessage(null);
      setAnnouncement("");
      reset();
    },
    [courseId, reset]
  );

  const submit = handleSubmit(async ({ question }) => {
    if (!courseId) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setAnnouncement("");

    const { signal } = (pendingRequest.current = new AbortController());
    const showAnswer = (answer: CourseAssistantAnswer, isWriting: boolean) =>
      setExchanges((current) => [
        ...current.slice(0, -1),
        { question, answer, isWriting },
      ]);

    setExchanges((current) => [
      ...current,
      { question, answer: null, isWriting: true },
    ]);

    try {
      const answer = await CourseAssistantCSService.ask(
        courseId,
        { question },
        {
          signal,
          onProgress: (partial) => {
            if (!signal.aborted) {
              showAnswer(partial, true);
            }
          },
        }
      );

      if (signal.aborted) {
        return;
      }

      showAnswer(answer, false);
      setAnnouncement(`Resposta pronta. ${answer.text ?? NO_TEXT_MESSAGE}`);
      reset();
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      // Recusada: volta a ser só o texto do campo.
      setExchanges((current) => current.slice(0, -1));
      ExceptionHandler.handle({
        error,
        errorMap: COURSE_ASSISTANT_ERROR_MESSAGES,
        onError: ({ message }) => setErrorMessage(message),
      });
    } finally {
      if (!signal.aborted) {
        setIsSubmitting(false);
      }
    }
  });

  function askSuggestion(question: string) {
    setValue("question", question);
    submit();
  }

  return {
    exchanges,
    errorMessage,
    announcement,
    formMethods,
    hasCourse: Boolean(courseId),
    isSubmitting,
    isDisabled: !courseId || isSubmitting,
    submit,
    askSuggestion,
  };
}
