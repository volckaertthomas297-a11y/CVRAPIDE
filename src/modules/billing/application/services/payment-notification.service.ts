import type { Payment, User } from "@prisma/client";

import { appConfig } from "@/modules/shared/core/config/app.config";
import { sendPaymentConfirmationEmail } from "@/modules/shared";
import { prisma } from "@/modules/database/client/prisma";

function formatAmount(amountCents: number, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
  }).format(amountCents / 100);
}

export async function sendPaymentConfirmationNotification(payment: Payment) {
  const fullPayment = await prisma.payment.findUnique({
    where: { id: payment.id },
    include: {
      user: true,
      document: true,
    },
  });

  if (!fullPayment?.user?.email) {
    return;
  }

  await sendPaymentConfirmationEmail({
    email: fullPayment.user.email,
    providerLabel: fullPayment.provider === "STRIPE" ? "Stripe" : "PayPal",
    amountLabel: formatAmount(fullPayment.amountCents, fullPayment.currency),
    documentTitle: fullPayment.document?.title ?? null,
    dashboardUrl: `${appConfig.url}/dashboard`,
  });
}

export async function sendPaymentConfirmationNotificationFromEntities(payment: Payment & { user: User; document: { title: string } | null }) {
  if (!payment.user.email) {
    return;
  }

  await sendPaymentConfirmationEmail({
    email: payment.user.email,
    providerLabel: payment.provider === "STRIPE" ? "Stripe" : "PayPal",
    amountLabel: formatAmount(payment.amountCents, payment.currency),
    documentTitle: payment.document?.title ?? null,
    dashboardUrl: `${appConfig.url}/dashboard`,
  });
}
