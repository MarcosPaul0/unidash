import { SetMetadata } from '@nestjs/common';

export const LIMIT_BY_EMAIL_KEY = 'limitByEmail';

/** Aplica também o limite por IP + e-mail do corpo da requisição. */
export const LimitByEmail = () => SetMetadata(LIMIT_BY_EMAIL_KEY, true);
