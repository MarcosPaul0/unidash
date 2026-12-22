import z from "zod";

export const askCourseAssistantDtoSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Escreva uma pergunta com pelo menos 3 caracteres")
    .max(500, "A pergunta pode ter no máximo 500 caracteres"),
});

export type AskCourseAssistantDto = z.infer<typeof askCourseAssistantDtoSchema>;
