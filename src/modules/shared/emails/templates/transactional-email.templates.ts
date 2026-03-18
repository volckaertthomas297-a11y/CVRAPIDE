import { appConfig } from "@/modules/shared/core/config/app.config";

function renderShell(title: string, intro: string, content: string, ctaLabel?: string, ctaUrl?: string) {
  const action = ctaLabel && ctaUrl
    ? `<p style="margin:24px 0;"><a href="${ctaUrl}" style="display:inline-block;background:#1d4ed8;color:#ffffff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:700;">${ctaLabel}</a></p>`
    : "";

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f5f7fb;padding:24px;color:#111827;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #dbe3f0;border-radius:18px;padding:32px;">
        <p style="margin:0 0 8px;color:#1d4ed8;font-weight:700;">${appConfig.name}</p>
        <h1 style="margin:0 0 16px;font-size:28px;">${title}</h1>
        <p style="margin:0 0 16px;color:#374151;line-height:1.7;">${intro}</p>
        <div style="color:#374151;line-height:1.7;">${content}</div>
        ${action}
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
        <p style="margin:0;color:#6b7280;font-size:14px;">${appConfig.name} · ${appConfig.company.email}</p>
      </div>
    </div>
  `;

  const text = [title, intro, content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(), ctaLabel && ctaUrl ? `${ctaLabel}: ${ctaUrl}` : ""]
    .filter(Boolean)
    .join("\n\n");

  return { html, text };
}

export function renderRegistrationConfirmationTemplate(input: { userName?: string | null; dashboardUrl: string }) {
  return renderShell(
    "Bienvenue sur CVFlash",
    `Bonjour ${input.userName?.trim() || ""}, votre inscription est confirmée.`.trim(),
    "<div>Votre espace est prêt. Vous pouvez générer un CV, créer une lettre de motivation et suivre vos téléchargements depuis votre dashboard.</div>",
    "Accéder à mon dashboard",
    input.dashboardUrl,
  );
}

export function renderPasswordResetTemplate(input: { resetUrl: string; expiresInMinutes: number }) {
  return renderShell(
    "Réinitialisation de mot de passe",
    "Nous avons reçu une demande de réinitialisation de mot de passe pour votre compte CVFlash.",
    `<div>Utilisez le lien ci-dessous pour choisir un nouveau mot de passe. Ce lien expire dans ${input.expiresInMinutes} minutes.</div><div>Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.</div>`,
    "Réinitialiser mon mot de passe",
    input.resetUrl,
  );
}

export function renderPaymentConfirmationTemplate(input: { providerLabel: string; amountLabel: string; documentTitle?: string | null; dashboardUrl: string }) {
  return renderShell(
    "Paiement confirmé",
    `Votre paiement ${input.providerLabel} a bien été validé.`,
    `<div>Montant réglé : <strong>${input.amountLabel}</strong>.</div>${input.documentTitle ? `<div>Document débloqué : <strong>${input.documentTitle}</strong>.</div>` : ""}<div>Vous pouvez retrouver votre document débloqué et vos prochains exports depuis votre dashboard.</div>`,
    "Voir mes documents",
    input.dashboardUrl,
  );
}

export function renderPdfReadyTemplate(input: { documentTitle: string; documentUrl: string }) {
  return renderShell(
    "Votre PDF est prêt",
    `Le téléchargement du document ${input.documentTitle} est disponible.`,
    "<div>Votre PDF validé est prêt à être récupéré. Si vous êtes connecté à CVFlash, vous pouvez le télécharger immédiatement.</div>",
    "Télécharger le PDF",
    input.documentUrl,
  );
}