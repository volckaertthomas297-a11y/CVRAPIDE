import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { RegisterForm } from "@/modules/auth/ui/forms/register-form";

export const metadata: Metadata = {
  title: "Inscription",
  description: "Créez votre compte CVFlash pour générer un CV, une lettre et débloquer vos exports PDF.",
};

export default async function RegisterPage() {
  const session = await auth();

  if (session?.user?.id) {
    redirect("/dashboard");
  }

  return (
    <section className="page auth-page">
      <RegisterForm />
      <p className="muted auth-switch">
        Déjà inscrit ? <Link href="/login">Se connecter</Link>
      </p>
    </section>
  );
}
