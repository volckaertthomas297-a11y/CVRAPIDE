import { createHash } from "crypto";

import nodemailer from "nodemailer";

import { appConfig } from "@/modules/shared/core/config/app.config";
import { getEnv } from "@/modules/shared/core/config/env";
import { logger } from "@/modules/shared/server/logger";

export type EmailTemplateType =
  | "registration-confirmation"
  | "password-reset"
  | "payment-confirmation"
  | "pdf-ready";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
  template: EmailTemplateType;
  metadata?: Record<string, unknown>;
}

export interface EmailSendResult {
  success: boolean;
  provider: string;
  messageId: string;
}

interface EmailProvider {
  send(email: EmailPayload): Promise<EmailSendResult>;
}

function createMessageId(email: EmailPayload) {
  const hash = createHash("sha256")
    .update(`${email.to}:${email.subject}:${email.template}:${JSON.stringify(email.metadata ?? {})}`)
    .digest("hex")
    .slice(0, 24);

  return `cvflash_${hash}`;
}

function resolveFromAddress(env: ReturnType<typeof getEnv>) {
  return env.EMAIL_FROM ?? `${appConfig.name} <no-reply@cvflash.local>`;
}

class ConsoleEmailProvider implements EmailProvider {
  async send(email: EmailPayload): Promise<EmailSendResult> {
    const env = getEnv();
    const recipient = env.EMAIL_LOG_RECIPIENT_OVERRIDE || email.to;
    const messageId = createMessageId(email);

    logger.info("email.console.sent", {
      provider: "console",
      from: resolveFromAddress(env),
      to: recipient,
      subject: email.subject,
      template: email.template,
      messageId,
      metadata: email.metadata ?? null,
    });

    return {
      success: true,
      provider: "console",
      messageId,
    };
  }
}

class SmtpEmailProvider implements EmailProvider {
  async send(email: EmailPayload): Promise<EmailSendResult> {
    const env = getEnv();
    const port = Number(env.EMAIL_SMTP_PORT ?? 0);

    if (!env.EMAIL_SMTP_HOST || !port) {
      throw new Error("Configuration SMTP incomplète.");
    }

    const transporter = nodemailer.createTransport({
      host: env.EMAIL_SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && env.EMAIL_SMTP_IGNORE_TLS !== "true",
      auth: env.EMAIL_SMTP_USER
        ? {
            user: env.EMAIL_SMTP_USER,
            pass: env.EMAIL_SMTP_PASSWORD,
          }
        : undefined,
    });

    const recipient = env.EMAIL_LOG_RECIPIENT_OVERRIDE || email.to;
    const result = await transporter.sendMail({
      from: resolveFromAddress(env),
      to: recipient,
      subject: email.subject,
      text: email.text,
      html: email.html,
      headers: {
        "X-CVFlash-Template": email.template,
      },
    });

    logger.info("email.smtp.sent", {
      provider: "smtp",
      host: env.EMAIL_SMTP_HOST,
      port,
      to: recipient,
      template: email.template,
      messageId: result.messageId,
      accepted: result.accepted,
      rejected: result.rejected,
      response: result.response,
    });

    return {
      success: true,
      provider: "smtp",
      messageId: result.messageId || createMessageId(email),
    };
  }
}

function resolveProvider(): EmailProvider {
  const env = getEnv();

  if (env.EMAIL_PROVIDER === "smtp") {
    return new SmtpEmailProvider();
  }

  return new ConsoleEmailProvider();
}

export async function sendEmail(email: EmailPayload) {
  const env = getEnv();
  const provider = resolveProvider();

  try {
    return await provider.send(email);
  } catch (error) {
    logger.error("email.send.failed", {
      provider: env.EMAIL_PROVIDER ?? "console",
      template: email.template,
      to: email.to,
      error,
    });

    if (env.EMAIL_PROVIDER === "smtp") {
      return new ConsoleEmailProvider().send(email);
    }

    throw error;
  }
}
