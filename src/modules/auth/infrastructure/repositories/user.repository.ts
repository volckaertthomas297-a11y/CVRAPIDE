import type { User } from "@prisma/client";

import { prisma } from "@/modules/database/client/prisma";

export async function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } });
}

export async function createCredentialsUser(input: {
  name?: string;
  email: string;
  passwordHash: string;
}): Promise<User> {
  return prisma.user.create({
    data: {
      name: input.name?.trim() || null,
      email: input.email,
      passwordHash: input.passwordHash,
    },
  });
}

export async function updateUserPassword(userId: string, passwordHash: string): Promise<User> {
  return prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
    },
  });
}
