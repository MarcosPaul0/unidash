import { RegisterStudentIncomingDataTokensRepository } from '@/domain/application/repositories/register-student-incoming-data-tokens-repository';
import { RegisterStudentIncomingDataToken } from '@/domain/entities/register-student-incoming-data-token';

export class InMemoryRegisterStudentIncomingDataTokensRepository
  implements RegisterStudentIncomingDataTokensRepository
{
  public items: RegisterStudentIncomingDataToken[] = [];

  async findByToken(
    token: string,
  ): Promise<RegisterStudentIncomingDataToken | null> {
    const registerStudentIncomingDataToken = this.items.find(
      (item) => item.token === token,
    );

    return registerStudentIncomingDataToken ?? null;
  }

  async create(
    registerStudentIncomingDataToken: RegisterStudentIncomingDataToken,
  ): Promise<void> {
    this.items.push(registerStudentIncomingDataToken);
  }

  async deleteManyByUserId(userId: string): Promise<void> {
    this.items = this.items.filter(
      (item) => item.userId.toString() !== userId,
    );
  }
}
