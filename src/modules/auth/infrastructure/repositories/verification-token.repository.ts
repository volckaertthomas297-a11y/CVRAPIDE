import { randomBytes, createHash } from "crypto";

import { prisma } from "@/modules/database/client/prisma";

const RESET_TOKEN_EXPIRATION_MINUTES = 30;

function hashVerificationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createPasswordResetToken() {
  return randomBytes(32).toString("hex");
}

export async function persistPasswordResetToken(email: string, rawToken: string) {
  const expires = new Date(Date.now() + RESET_TOKEN_EXPIRATION_MINUTES * 60 * 1000);
  const hashedToken = hashVerificationToken(rawToken);

  await prisma.verificationToken.deleteMany({
    where: {
      identifier: email,
    },
  });

  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token: hashedToken,
      expires,
    },
  });

  return {
    hashedToken,
    expires,
    expiresInMinutes: RESET_TOKEN_EXPIRATION_MINUTES,
  };
}

export async function consumePasswordResetToken(email: string, rawToken: string) {
  const hashedToken = hashVerificationToken(rawToken);
  const now = new Date();

  const record = await prisma.verificationToken.findUnique({
    where: {
      identifier_token: {
        identifier: email,
        token: hashedToken,
      },
    },
  });

  if (!record || record.expires <= now) {
    return null;
  }

  await prisma.verificationToken.delete({
    where: {
      identifier_token: {
        identifier: email,
        token: hashedToken,
      },
    },
  });

  return record;
}

export async function removeExpiredVerificationTokens() {
  await prisma.verificationToken.deleteMany({
    where: {
      expires: {
        lt: new Date(),
      },
    },
  });
}
