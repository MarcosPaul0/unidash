import type { PrismaClient } from '@prisma/client';

/** Com ela, o próprio PostgreSQL recusa qualquer escrita. */
export function readOnlyUrl(url: string) {
  const readOnly = new URL(url);
  readOnly.searchParams.set('options', '-c default_transaction_read_only=on');

  return readOnly.toString();
}

export async function assertReadOnly(prisma: PrismaClient) {
  const [{ default_transaction_read_only: value }] = await prisma.$queryRaw<
    { default_transaction_read_only: string }[]
  >`show default_transaction_read_only`;

  if (value !== 'on') {
    throw new Error('A conexão com o banco não é somente leitura.');
  }
}
