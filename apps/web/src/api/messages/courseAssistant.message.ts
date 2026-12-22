import { HTTP_STATUS } from "@unidash/lib/baseApiClient";

export const COURSE_ASSISTANT_ERROR_MESSAGES = {
  [HTTP_STATUS.tooManyRequests]:
    "Muitas perguntas. Aguarde um minuto e tente novamente.",
  [HTTP_STATUS.serviceUnavailable]:
    "O assistente está indisponível no momento. Tente novamente em instantes.",
} as const;
