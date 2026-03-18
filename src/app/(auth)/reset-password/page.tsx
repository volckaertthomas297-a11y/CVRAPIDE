import { ResetPasswordForm } from "@/modules/auth/ui/forms/reset-password-form";

interface ResetPasswordPageProps {
  searchParams: Promise<{ email?: string; token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { email = "", token = "" } = await searchParams;

  if (!email || !token) {
    return (
      <section className="page">
        <div className="card auth-panel">
          <h1>Lien invalide</h1>
          <p className="muted">Le lien de réinitialisation est incomplet ou expiré.</p>
          <p className="muted">Demandez un nouveau lien depuis la page de mot de passe oublié pour continuer.</p>
        </div>
      </section>
    );
  }

  return <ResetPasswordForm email={email} token={token} />;
}
