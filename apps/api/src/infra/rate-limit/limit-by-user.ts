import { SetMetadata } from '@nestjs/common';

export const LIMIT_BY_USER_KEY = 'limitByUser';

/** Aplica o limite por usuário logado. */
export const LimitByUser = () => SetMetadata(LIMIT_BY_USER_KEY, true);
