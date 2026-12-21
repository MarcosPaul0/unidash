import { Hasher } from '@/domain/application/cryptography/hasher';

export class FakeHasher implements Hasher {
  static GENERATED_PASSWORD = 'generated-password';

  async hash(plain: string): Promise<string> {
    return plain.concat('-hashed');
  }

  async compare(plain: string, hash: string): Promise<boolean> {
    return plain.concat('-hashed') === hash;
  }

  generatePassword(): string {
    return FakeHasher.GENERATED_PASSWORD;
  }
}
