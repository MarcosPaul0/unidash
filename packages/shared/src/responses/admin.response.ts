import { USER_ROLE, type UserRole } from "../constants/user-role";
export { USER_ROLE, type UserRole };

export interface AdminResponse {
  admin: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    accountActivatedAt?: Date | null;
    createdAt: Date;
    updatedAt?: Date | null;
  };
}
