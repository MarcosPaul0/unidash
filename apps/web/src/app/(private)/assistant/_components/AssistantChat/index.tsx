"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PaperPlaneRightIcon } from "@phosphor-icons/react/dist/ssr";
import {
  AskCourseAssistantDto,
  askCourseAssistantDtoSchema,
} from "@repo/shared/dtos/courseAssistant.dto";
import { CourseAssistantAnswer } from "@repo/shared/responses/courseAssistant.response";
import { ExceptionHandler } from "@unidash/api/errors/exception.handler";
import { COURSE_ASSISTANT_ERROR_MESSAGES } from "@unidash/api/messages/courseAssistant.message";
import { Button } from "@unidash/components/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@unidash/components/Card";
import { Form } from "@unidash/components/Form";
import { FormTextarea } from "@unidash/components/FormTextarea";
import { CourseAssistantCSService } from "@unidash/services/courseAssistant/courseAssistant.cs.service";
import { useCourseStore } from "@unidash/store/course.store";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { AssistantAnswer, NO_TEXT_MESSAGE } from "../AssistantAnswer";
import { SUGGESTED_QUESTIONS } from "./assistantChat.constant";

interface Exchange {
  question: string;
  answer: CourseAssistantAnswer;
  isWriting: boolean;
}

export function AssistantChat() {
  const { activeCourse } = useCourseStore();

  // A chave recomeça a conversa quando o curso muda: as respostas são do curso anterior.
  return <CourseChat key={activeCourse?.id} courseId={activeCourse?.id} />;
}

function CourseChat({ courseId }: { courseId?: string }) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const pendingRequest = useRef<AbortController>(null);

  // Trocar de curso ou sair da página cancela a pergunta em andamento.
  useEffect(() => () => pendingRequest.current?.abort(), []);

  const formMethods = useForm<AskCourseAssistantDto>({
    resolver: zodResolver(askCourseAssistantDtoSchema),
    defaultValues: { question: "" },
  });

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = formMethods;

  const isWriting = exchanges[0]?.isWriting ?? false;
  const isDisabled = !courseId || isSubmitting;

  async function ask({ question }: AskCourseAssistantDto) {
    if (!courseId) {
      return;
    }

    setErrorMessage(null);
    setAnnouncement("");

    const { signal } = (pendingRequest.current = new AbortController());

    // A primeira resposta parcial entra no topo; as seguintes a substituem.
    let shown = 0;
    const show = (answer: CourseAssistantAnswer, isWriting: boolean) => {
      const replaced = shown;
      shown = 1;
      setExchanges((current) => [
        { question, answer, isWriting },
        ...current.slice(replaced),
      ]);
    };

    try {
      const answer = await CourseAssistantCSService.ask(
        courseId,
        { question },
        { signal, onProgress: (partial) => show(partial, true) }
      );

      show(answer, false);
      setAnnouncement(`Resposta pronta. ${answer.text ?? NO_TEXT_MESSAGE}`);
      reset();
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      ExceptionHandler.handle({
        error,
        errorMap: COURSE_ASSISTANT_ERROR_MESSAGES,
        onError: ({ message }) => setErrorMessage(message),
      });
    }
  }

  function askSuggestion(question: string) {
    setValue("question", question);
    handleSubmit(ask)();
  }

  return (
    <div className="flex flex-col gap-4 md:gap-8 w-full max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Assistente do curso</CardTitle>

          <CardDescription className="text-foreground/70 text-base">
            Pergunte o que os dados do sistema permitem inferir sobre o curso e
            os critérios do INEP. Cada pergunta é respondida separadamente e
            nada fica gravado.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <Form {...formMethods}>
            <form onSubmit={handleSubmit(ask)} className="flex flex-col gap-4">
              <FormTextarea
                control={control}
                name="question"
                label="Sua pergunta"
                placeholder="Ex.: O curso atende ao critério de produção docente?"
                helper={errors.question?.message}
                disabled={isDisabled}
              />

              {!courseId && (
                <p>Selecione um curso na barra acima para perguntar.</p>
              )}

              {errorMessage && (
                <p role="alert" className="text-destructive">
                  {errorMessage}
                </p>
              )}

              <Button
                type="submit"
                className="self-end"
                aria-label="Perguntar"
                isLoading={isSubmitting}
                disabled={isDisabled}
              >
                <PaperPlaneRightIcon weight="bold" /> Perguntar
              </Button>
            </form>
          </Form>

          <section aria-label="Sugestões de perguntas">
            <ul className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => askSuggestion(question)}
                    className={`
                      rounded-full border border-primary px-3 py-1.5 text-sm text-primary text-left
                      cursor-pointer transition-colors hover:bg-primary hover:text-primary-foreground
                      disabled:pointer-events-none disabled:opacity-50
                    `}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </CardContent>
      </Card>

      {isSubmitting && !isWriting && (
        <p role="status">
          Analisando os dados do curso. A primeira resposta pode demorar mais.
        </p>
      )}

      {/* Leitores de tela ouvem a resposta uma vez, pronta, e não a cada palavra. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex flex-col gap-4 md:gap-8">
        {exchanges.map(({ question, answer, isWriting }, index) => (
          <AssistantAnswer
            key={exchanges.length - index}
            question={question}
            answer={answer}
            isWriting={isWriting}
          />
        ))}
      </div>
    </div>
  );
}
