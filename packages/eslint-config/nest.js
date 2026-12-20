// @ts-check
import { baseConfig } from './base.js';

/** Configuração ESLint para a API (NestJS). */
export default [
  ...baseConfig,
  {
    languageOptions: {
      globals: {
        node: true,
        es2021: true,
      },
    },
  },
];
