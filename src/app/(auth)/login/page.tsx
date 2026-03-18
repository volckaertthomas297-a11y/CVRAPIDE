import type { Metadata } from "next";

import { LoginForm } from "@/modules/auth/ui/forms/login-form";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à CVFlash pour retrouver votre dashboard, vos documents et vos paiements.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/dashboard";

  return (
    <section className="page">
      <LoginForm callbackUrl={callbackUrl} />
    </section>
  );
}
