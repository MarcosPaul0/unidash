import {
  AssistantFact,
  CourseAssistantAnswer,
} from "@repo/shared/responses/courseAssistant.response";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@unidash/components/Card";
import { cn } from "@unidash/lib/cn";
import { ReactNode } from "react";
import { REQUIREMENT_STATUS } from "./assistantAnswer.constant";

interface AssistantAnswerProps {
  question: string;
  answer: CourseAssistantAnswer;
  /** O modelo ainda escreve: o texto pode faltar ou estar pela metade. */
  isWriting?: boolean;
}

const WRITING_MESSAGE = "Escrevendo a explicação…";

export const NO_TEXT_MESSAGE =
  "O texto explicativo não ficou disponível. Estes são os fatos calculados pelo sistema.";

export function AssistantAnswer({
  question,
  answer,
  isWriting = false,
}: AssistantAnswerProps) {
  const { topic, text, facts, citedFactIds, requirements } = answer;

  const hasCitedFacts = text !== null && !isWriting;
  const citedFacts = facts.filter((fact) => citedFactIds.includes(fact.id));
  const otherFacts = facts.filter((fact) => !citedFactIds.includes(fact.id));

  return (
    <Card role="article" aria-label={question}>
      <CardHeader>
        <CardTitle className="leading-snug">{question}</CardTitle>

        {topic && (
          <p className="text-sm text-foreground/70">
            {topic.label}
            {topic.indicator && ` · INEP ${topic.indicator}`}
          </p>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        <p className="text-lg">
          {text ?? (isWriting ? WRITING_MESSAGE : NO_TEXT_MESSAGE)}
        </p>

        {hasCitedFacts && citedFacts.length > 0 && (
          <Section title="Fatos citados">
            <FactList facts={citedFacts} />
          </Section>
        )}

        {!hasCitedFacts && facts.length > 0 && (
          <Section title="Fatos do sistema">
            <FactList facts={facts} />
          </Section>
        )}

        {requirements.length > 0 && (
          <Section title="O que o critério do INEP pede">
            <ul className="flex flex-col gap-3">
              {requirements.map((requirement) => (
                <li key={requirement.text}>
                  <span className="flex flex-wrap items-center gap-2">
                    {requirement.text}

                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold",
                        REQUIREMENT_STATUS[requirement.status].className
                      )}
                    >
                      {REQUIREMENT_STATUS[requirement.status].label}
                    </span>
                  </span>

                  {requirement.factIds.length > 0 && (
                    <p className="text-sm text-foreground/70">
                      {facts
                        .filter((fact) => requirement.factIds.includes(fact.id))
                        .map((fact) => fact.text)
                        .join("; ")}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {answer.limitations.length > 0 && (
          <Section title="Limitações">
            <TextList items={answer.limitations} />
          </Section>
        )}

        {answer.availableTopics.length > 0 && (
          <Section title="Temas disponíveis">
            <TextList items={answer.availableTopics} />
          </Section>
        )}

        {hasCitedFacts && otherFacts.length > 0 && (
          <details open>
            <summary className="cursor-pointer font-semibold text-primary">
              Outros fatos do tema ({otherFacts.length})
            </summary>

            <div className="pt-2">
              <FactList facts={otherFacts} />
            </div>
          </details>
        )}

        <p className="border-t pt-4 text-sm text-foreground/70">
          {answer.notice}
        </p>
      </CardContent>
    </Card>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-title font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function FactList({ facts }: { facts: AssistantFact[] }) {
  return (
    <ul className="list-disc pl-5">
      {facts.map((fact) => (
        <li key={fact.id}>
          {fact.text}{" "}
          <span className="text-sm text-foreground/70">
            (período: {fact.period})
          </span>
        </li>
      ))}
    </ul>
  );
}

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
