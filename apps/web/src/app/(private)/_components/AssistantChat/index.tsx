import { PaperPlaneRightIcon } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@unidash/components/Button";
import { Form } from "@unidash/components/Form";
import { FormTextarea } from "@unidash/components/FormTextarea";
import { CourseAssistant } from "@unidash/hooks/useCourseAssistant";
import { useEffect, useRef } from "react";
import { AssistantAnswer } from "../AssistantAnswer";
import { SUGGESTED_QUESTIONS } from "./assistantChat.constant";

interface AssistantChatProps {
  assistant: CourseAssistant;
}

export function AssistantChat({ assistant }: AssistantChatProps) {
  const { exchanges, errorMessage, formMethods, isDisabled } = assistant;
  const conversation = useRef<HTMLDivElement>(null);

  // Leva à pergunta mais nova ao enviar e ao reabrir; a resposta cresce abaixo dela.
  useEffect(() => {
    const newest = conversation.current?.lastElementChild;

    if (exchanges.length > 0 && newest instanceof HTMLElement) {
      conversation.current!.scrollTop = newest.offsetTop;
    }
  }, [exchanges.length]);

  return (
    <>
      <div
        ref={conversation}
        className="relative flex-1 overflow-y-auto overscroll-contain"
      >
        {exchanges.length === 0 ? (
          <Welcome assistant={assistant} />
        ) : (
          exchanges.map((exchange, index) => (
            <AssistantAnswer key={index} {...exchange} />
          ))
        )}
      </div>

      <Form {...formMethods}>
        <form
          onSubmit={assistant.submit}
          className="flex flex-col gap-2 border-t p-4"
        >
          <FormTextarea
            control={formMethods.control}
            name="question"
            label="Sua pergunta"
            placeholder="Ex.: O curso atende ao critério de produção docente?"
            helper={formMethods.formState.errors.question?.message}
            disabled={isDisabled}
            className="max-h-32"
          />

          {!assistant.hasCourse && (
            <p>Selecione um curso na barra acima para perguntar.</p>
          )}

          {errorMessage && (
            <p role="alert" className="text-destructive">
              {errorMessage}
            </p>
          )}

          <Button
            type="submit"
            size="sm"
            className="self-end"
            aria-label="Perguntar"
            isLoading={assistant.isSubmitting}
            disabled={isDisabled}
          >
            <PaperPlaneRightIcon weight="bold" /> Perguntar
          </Button>
        </form>
      </Form>
    </>
  );
}

function Welcome({ assistant }: AssistantChatProps) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <p className="text-foreground/70">
        Pergunte o que os dados do sistema permitem inferir sobre o curso e os
        critérios do INEP. Cada pergunta é respondida separadamente e nada fica
        gravado.
      </p>

      <section aria-label="Sugestões de perguntas">
        <ul className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((question) => (
            <li key={question}>
              <button
                type="button"
                disabled={assistant.isDisabled}
                onClick={() => assistant.askSuggestion(question)}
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
    </div>
  );
}
