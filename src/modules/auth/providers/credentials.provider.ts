import type { SignInContract } from "@/modules/auth/contracts/sign-in.contract";

export function createCredentialsPayload(input: SignInContract) {
  return {
    ...input,
    strategy: "credentials-placeholder" as const,
  };
}
