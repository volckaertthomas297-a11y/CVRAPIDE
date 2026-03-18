import { loginSchema, type LoginInput } from "@/modules/auth/domain/schemas/auth.schema";
import { findUserByEmail } from "@/modules/auth/infrastructure/repositories/user.repository";
import { verifyPassword } from "@/modules/auth/infrastructure/security/password";

export async function authenticateUser(payload: LoginInput) {
  const parsed = loginSchema.parse(payload);
  const user = await findUserByEmail(parsed.email);

  if (!user?.passwordHash) {
    return null;
  }

  const isValidPassword = await verifyPassword(parsed.password, user.passwordHash);

  if (!isValidPassword) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
  };
}
