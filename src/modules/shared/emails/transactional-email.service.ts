import { sendEmail } from "@/modules/shared/emails/email.provider";
import {
  renderPasswordResetTemplate,
  renderPaymentConfirmationTemplate,
  renderPdfReadyTemplate,
  renderRegistrationConfirmationTemplate,
} from "@/modules/shared/emails/templates/transactional-email.templates";

export async function sendRegistrationConfirmationEmail(input: {
  email: string;
  userName?: string | null;
  dashboardUrl: string;
}) {
  const rendered = renderRegistrationConfirmationTemplate(input);

  return sendEmail({
    to: input.email,
    subject: "Bienvenue sur CVFlash",
    template: "registration-confirmation",
    html: rendered.html,
    text: rendered.text,
    metadata: {
      dashboardUrl: input.dashboardUrl,
    },
  });
}

export async function sendPasswordResetEmail(input: {
  email: string;
  resetUrl: string;
  expiresInMinutes: number;
}) {
  const rendered = renderPasswordResetTemplate(input);

  return sendEmail({
    to: input.email,
    subject: "Réinitialisation de votre mot de passe CVFlash",
    template: "password-reset",
    html: rendered.html,
    text: rendered.text,
    metadata: {
      resetUrl: input.resetUrl,
      expiresInMinutes: input.expiresInMinutes,
    },
  });
}

export async function sendPaymentConfirmationEmail(input: {
  email: string;
  providerLabel: string;
  amountLabel: string;
  documentTitle?: string | null;
  dashboardUrl: string;
}) {
  const rendered = renderPaymentConfirmationTemplate(input);

  return sendEmail({
    to: input.email,
    subject: "Paiement confirmé sur CVFlash",
    template: "payment-confirmation",
    html: rendered.html,
    text: rendered.text,
    metadata: {
      providerLabel: input.providerLabel,
      amountLabel: input.amountLabel,
      documentTitle: input.documentTitle,
    },
  });
}

export async function sendPdfReadyEmail(input: {
  email: string;
  documentTitle: string;
  documentUrl: string;
}) {
  const rendered = renderPdfReadyTemplate(input);

  return sendEmail({
    to: input.email,
    subject: "Votre PDF CVFlash est prêt",
    template: "pdf-ready",
    html: rendered.html,
    text: rendered.text,
    metadata: {
      documentTitle: input.documentTitle,
      documentUrl: input.documentUrl,
    },
  });
}
