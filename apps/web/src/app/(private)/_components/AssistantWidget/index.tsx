"use client";

import { ChatCircleTextIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@unidash/components/Button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@unidash/components/Popover";
import { useCourseAssistant } from "@unidash/hooks/useCourseAssistant";
import { useAuthStore } from "@unidash/store/auth.store";
import { useCourseStore } from "@unidash/store/course.store";
import { AssistantChat } from "../AssistantChat";

const TITLE = "Assistente do curso";

export function AssistantWidget() {
  const { isAuthenticated } = useAuthStore();

  // Sair da conta desmonta o widget e, com ele, a conversa.
  return isAuthenticated ? <Widget /> : null;
}

function Widget() {
  const { activeCourse } = useCourseStore();

  // A conversa fica aqui, fora do popover, que desmonta ao fechar.
  const assistant = useCourseAssistant(activeCourse?.id);

  function focusQuestion(event: Event) {
    if (!assistant.isDisabled) {
      event.preventDefault();
      assistant.formMethods.setFocus("question");
    }
  }

  return (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            aria-label={TITLE}
            className="fixed bottom-4 right-4 md:bottom-6 md:right-8 z-40 size-14 rounded-full p-0 shadow-lg"
          >
            <ChatCircleTextIcon weight="bold" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          aria-label={TITLE}
          side="top"
          align="end"
          sideOffset={12}
          collisionPadding={16}
          avoidCollisions={false}
          onOpenAutoFocus={focusQuestion}
          onInteractOutside={(event) => event.preventDefault()}
          className={`
            z-40 flex flex-col p-0 overflow-hidden rounded-2xl shadow-xl
            w-[28rem] h-[min(44rem,var(--radix-popover-content-available-height))]
            max-md:w-[calc(100vw-2rem)] max-md:h-(--radix-popover-content-available-height)
          `}
        >
          <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
            <h2 className="font-title font-semibold text-lg">{TITLE}</h2>

            <PopoverClose
              aria-label="Fechar assistente"
              className="cursor-pointer rounded-md p-1 hover:bg-muted"
            >
              <XIcon className="size-5" />
            </PopoverClose>
          </header>

          <AssistantChat assistant={assistant} />
        </PopoverContent>
      </Popover>

      {/* Leitores de tela ouvem a resposta uma vez, pronta, e não a cada palavra. */}
      <p aria-live="polite" className="sr-only">
        {assistant.announcement}
      </p>
    </>
  );
}
