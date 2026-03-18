import { ZodError } from "zod";

import { appConfig } from "@/modules/shared/core/config/app.config";
import { sendPasswordResetEmail, sendRegistrationConfirmationEmail } from "@/modules/shared";
import { AuthError } from "@/modules/auth/domain/errors/auth.errors";
import {
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type RegisterInput,
  type ResetPasswordInput,
} from "@/modules/auth/domain/schemas/auth.schema";
import {
  createCredentialsUser,
  findUserByEmail,
  updateUserPassword,
} from "@/modules/auth/infrastructure/repositories/user.repository";
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  persistPasswordResetToken,
  removeExpiredVerificationTokens,
} from "@/modules/auth/infrastructure/repositories/verification-token.repository";
import { hashPassword } from "@/modules/auth/infrastructure/security/password";
import type { AuthUser } from "@/types/auth";

function getDashboardUrl() {
  return `${appConfig.url}/dashboard`;
}

function getResetUrl(email: string, token: string) {
  const params = new URLSearchParams({ email, token });
  return `${appConfig.url}/reset-password?${params.toString()}`;
}

export async function registerUser(payload: RegisterInput): Promise<AuthUser> {
  const parsed = registerSchema.parse(payload);
  const existingUser = await findUserByEmail(parsed.email);

  if (existingUser) {
    throw new AuthError("Un compte existe déjà avec cette adresse email", "EMAIL_ALREADY_USED", 409);
  }

  const passwordHash = await hashPassword(parsed.password);
  const user = await createCredentialsUser({
    name: parsed.name,
    email: parsed.email,
    passwordHash,
  });

  await sendRegistrationConfirmationEmail({
    email: user.email,
    userName: user.name,
    dashboardUrl: getDashboardUrl(),
  });

  return {
    id: user.id,
    email: user.email,
    name: user.name,
  };
}

export async function requestPasswordReset(payload: ForgotPasswordInput) {
  const parsed = forgotPasswordSchema.parse(payload);
  await removeExpiredVerificationTokens();

  const user = await findUserByEmail(parsed.email);

  if (!user) {
    return { success: true };
  }

  const token = createPasswordResetToken();
  const persisted = await persistPasswordResetToken(user.email, token);

  await sendPasswordResetEmail({
    email: user.email,
    resetUrl: getResetUrl(user.email, token),
    expiresInMinutes: persisted.expiresInMinutes,
  });

  return { success: true };
}

export async function resetPassword(payload: ResetPasswordInput) {
  const parsed = resetPasswordSchema.parse(payload);
  const user = await findUserByEmail(parsed.email);

  if (!user) {
    throw new AuthError("Lien de réinitialisation invalide", "INVALID_RESET_LINK", 400);
  }

  const consumedToken = await consumePasswordResetToken(user.email, parsed.token);

  if (!consumedToken) {
    throw new AuthError("Lien de réinitialisation invalide ou expiré", "INVALID_RESET_LINK", 400);
  }

  const passwordHash = await hashPassword(parsed.password);
  await updateUserPassword(user.id, passwordHash);

  return { success: true };
}

export function mapRegisterValidationError(error: ZodError) {
  return error.flatten().fieldErrors;
}
