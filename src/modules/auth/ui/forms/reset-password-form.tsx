"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function ResetPasswordForm({ email, token }: { email: string; token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setMessage(null);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          token,
          password,
          confirmPassword,
        }),
      });

      const payload = (await response.json()) as {
        success: boolean;
        data?: { message?: string };
        error?: { message?: string };
      };

      if (!response.ok || !payload.success) {
        throw new Error(payload.error?.message ?? "Impossible de réinitialiser le mot de passe.");
      }

      setMessage(payload.data?.message ?? "Mot de passe réinitialisé.");
      setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 1200);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="card auth-panel">
      <h1>Réinitialiser le mot de passe</h1>
      <p className="muted">Choisissez un nouveau mot de passe sécurisé pour votre compte {email}.</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Nouveau mot de passe</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
          />
        </label>
        <label className="field">
          <span>Confirmer le mot de passe</span>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
          />
        </label>
        <span className="muted">Utilisez au minimum 8 caractères. Évitez un mot de passe déjà utilisé sur un autre site.</span>
        {message ? <p className="success-message">{message}</p> : null}
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
        <button className="button-primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Réinitialisation..." : "Mettre à jour mon mot de passe"}
        </button>
      </form>
      <p className="muted">
        Retour à <Link href="/login">la connexion</Link>
      </p>
    </section>
  );
}
