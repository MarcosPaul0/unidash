// @ts-check
import { FlatCompat } from '@eslint/eslintrc';

// Os presets do Next são resolvidos a partir deste pacote, onde
// eslint-config-next está declarado como dependência.
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

/** Configuração ESLint para o app web (Next.js). */
export default [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    ignores: ['.next/', 'node_modules/', 'next-env.d.ts'],
  },
];
