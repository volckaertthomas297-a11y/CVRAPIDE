import type { SignInContract } from "@/modules/auth/contracts/sign-in.contract";

export async function signInUseCase(input: SignInContract) {
  return {
    status: "placeholder" as const,
    input,
  };
}
