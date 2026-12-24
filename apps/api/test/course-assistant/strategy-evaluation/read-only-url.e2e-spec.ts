import { PrismaClient } from '@prisma/client';
import { assertReadOnly, readOnlyUrl } from './read-only-url';

describe('Read-only connection (E2E)', () => {
  let writer: PrismaClient;
  let reader: PrismaClient;

  beforeAll(async () => {
    writer = new PrismaClient();
    reader = new PrismaClient({
      datasourceUrl: readOnlyUrl(process.env.DB_URL!),
    });
    await writer.course.create({ data: { name: 'Curso' } });
  });

  afterAll(async () => {
    await writer.$disconnect();
    await reader.$disconnect();
  });

  it('EVAL-05 reads the database and has every write refused', async () => {
    expect(await reader.course.findMany()).toHaveLength(1);

    await expect(
      reader.course.updateMany({ data: { name: 'Outro' } }),
    ).rejects.toThrow(/read-only transaction/);
    await expect(
      reader.course.create({ data: { name: 'Novo' } }),
    ).rejects.toThrow(/read-only transaction/);
    expect((await writer.course.findMany()).map(({ name }) => name)).toEqual([
      'Curso',
    ]);
  });

  it('EVAL-05 refuses to go on with a connection that can write', async () => {
    await expect(assertReadOnly(reader)).resolves.toBeUndefined();
    await expect(assertReadOnly(writer)).rejects.toThrow('somente leitura');
  });
});
