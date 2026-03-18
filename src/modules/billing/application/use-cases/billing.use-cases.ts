import { CheckoutPaymentIntent, OrderApplicationContextUserAction } from "@paypal/paypal-server-sdk";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import type { Prisma, PaymentProvider, PaymentStatus } from "@prisma/client";
import Stripe from "stripe";

import { sendPaymentConfirmationNotification } from "@/modules/billing/application/services/payment-notification.service";
import { prisma } from "@/modules/database/client/prisma";
import {
  DEFAULT_CURRENCY,
  DOCUMENT_PRICE_CENTS,
  findDocumentForBilling,
  findPendingPaymentForDocument,
  findSucceededPaymentForDocument,
  getAppBaseUrl,
  getPaypalControllers,
  getStripeClient,
  getStripePublishableKey,
  normalizePaymentStatus,
} from "@/modules/billing/providers/billing.provider";
import type { BillingCheckoutPayload, BillingCheckoutResponse, DocumentAccessSnapshot, PaymentProviderCode } from "@/modules/billing/contracts/checkout.contract";

function generateCheckoutToken(documentId: string, provider: PaymentProviderCode) {
  return `${provider}_${documentId}_${randomUUID().replace(/-/g, "")}`;
}

function buildPaymentMetadata(documentId: string) {
  return {
    scope: "document_export",
    documentId,
    futureMode: "subscription_ready",
  } satisfies Prisma.JsonObject;
}

async function lockPaymentRecord(userId: string, documentId: string) {
  return prisma.$transaction(async (tx) => {
    const existingSucceeded = await tx.payment.findFirst({
      where: {
        userId,
        documentId,
        status: "SUCCEEDED",
        unlockedAt: {
          not: null,
        },
      },
    });

    if (existingSucceeded) {
      return {
        kind: "already_unlocked" as const,
        payment: existingSucceeded,
      };
    }

    return {
      kind: "continue" as const,
      payment: null,
    };
  });
}

async function createLocalPendingPayment(userId: string, documentId: string, provider: PaymentProvider) {
  const existingPending = await findPendingPaymentForDocument(userId, documentId, provider);

  if (existingPending) {
    return existingPending;
  }

  return prisma.payment.create({
    data: {
      userId,
      documentId,
      provider,
      amountCents: DOCUMENT_PRICE_CENTS,
      currency: DEFAULT_CURRENCY,
      status: "PENDING",
      checkoutToken: generateCheckoutToken(documentId, provider === "STRIPE" ? "stripe" : "paypal"),
      metadata: buildPaymentMetadata(documentId),
    },
  });
}

export async function createStripePaymentIntent(input: BillingCheckoutPayload, userId: string): Promise<BillingCheckoutResponse> {
  const document = await findDocumentForBilling(input.documentId, userId);

  if (!document) {
    throw new Error("Document introuvable ou non autorisé.");
  }

  const lockState = await lockPaymentRecord(userId, input.documentId);

  if (lockState.kind === "already_unlocked") {
    return {
      paymentId: lockState.payment.id,
      documentId: input.documentId,
      unlocked: true,
      provider: "stripe",
      amountCents: lockState.payment.amountCents,
      currency: lockState.payment.currency,
      stripe: {
        publishableKey: getStripePublishableKey(),
        clientSecret: null,
      },
    };
  }

  const payment = await createLocalPendingPayment(userId, input.documentId, "STRIPE");
  const stripe = getStripeClient();

  if (!stripe) {
    return {
      paymentId: payment.id,
      documentId: input.documentId,
      unlocked: false,
      provider: "stripe",
      amountCents: payment.amountCents,
      currency: payment.currency,
      stripe: {
        publishableKey: getStripePublishableKey(),
        clientSecret: null,
      },
    };
  }

  if (payment.providerIntentId) {
    return {
      paymentId: payment.id,
      documentId: input.documentId,
      unlocked: false,
      provider: "stripe",
      amountCents: payment.amountCents,
      currency: payment.currency,
      stripe: {
        publishableKey: getStripePublishableKey(),
        clientSecret: payment.providerRef,
      },
    };
  }

  const intent = await stripe.paymentIntents.create({
    amount: payment.amountCents,
    currency: payment.currency.toLowerCase(),
    metadata: {
      paymentId: payment.id,
      userId,
      documentId: input.documentId,
      kind: "document_export",
    },
    automatic_payment_methods: {
      enabled: true,
    },
  }, {
    idempotencyKey: `stripe_intent_${payment.id}`,
  });

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerIntentId: intent.id,
      providerRef: intent.client_secret,
      idempotencyKey: `stripe_intent_${payment.id}`,
      status: intent.status === "succeeded" ? "SUCCEEDED" : "REQUIRES_ACTION",
    },
  });

  return {
    paymentId: updated.id,
    documentId: input.documentId,
    unlocked: updated.status === "SUCCEEDED",
    provider: "stripe",
    amountCents: updated.amountCents,
    currency: updated.currency,
    stripe: {
      publishableKey: getStripePublishableKey(),
      clientSecret: intent.client_secret,
    },
  };
}

function extractPaypalApproveUrl(links: Array<{ rel?: string; href?: string }> | undefined) {
  return links?.find((link) => link.rel === "approve")?.href ?? null;
}

export async function createPaypalOrder(input: BillingCheckoutPayload, userId: string): Promise<BillingCheckoutResponse> {
  const document = await findDocumentForBilling(input.documentId, userId);

  if (!document) {
    throw new Error("Document introuvable ou non autorisé.");
  }

  const existingSucceeded = await findSucceededPaymentForDocument(userId, input.documentId);

  if (existingSucceeded) {
    return {
      paymentId: existingSucceeded.id,
      documentId: input.documentId,
      unlocked: true,
      provider: "paypal",
      amountCents: existingSucceeded.amountCents,
      currency: existingSucceeded.currency,
      paypal: {
        orderId: existingSucceeded.providerOrderId,
        approveUrl: null,
      },
    };
  }

  const payment = await createLocalPendingPayment(userId, input.documentId, "PAYPAL");
  const controllers = getPaypalControllers();

  if (!controllers) {
    return {
      paymentId: payment.id,
      documentId: input.documentId,
      unlocked: false,
      provider: "paypal",
      amountCents: payment.amountCents,
      currency: payment.currency,
      paypal: {
        orderId: payment.providerOrderId ?? null,
        approveUrl: null,
      },
    };
  }

  if (payment.providerOrderId) {
    return {
      paymentId: payment.id,
      documentId: input.documentId,
      unlocked: false,
      provider: "paypal",
      amountCents: payment.amountCents,
      currency: payment.currency,
      paypal: {
        orderId: payment.providerOrderId,
        approveUrl: null,
      },
    };
  }

  const baseUrl = getAppBaseUrl();
  const response = await controllers.orders.createOrder({
    body: {
      intent: CheckoutPaymentIntent.Capture,
      purchaseUnits: [
        {
          referenceId: payment.id,
          amount: {
            currencyCode: payment.currency,
            value: (payment.amountCents / 100).toFixed(2),
          },
          customId: input.documentId,
          description: `Déblocage PDF CVFlash - ${document.title}`,
        },
      ],
      applicationContext: {
        brandName: "CVFlash",
        userAction: OrderApplicationContextUserAction.PayNow,
        returnUrl: `${baseUrl}/documents/${input.documentId}?paypal=success`,
        cancelUrl: `${baseUrl}/documents/${input.documentId}?paypal=cancel`,
      },
    },
    prefer: "return=representation",
  });

  const order = response.result;

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: order.id ?? payment.providerOrderId,
      providerRef: order.id ?? payment.providerRef,
      status: order.status === "COMPLETED" ? "SUCCEEDED" : "REQUIRES_ACTION",
    },
  });

  return {
    paymentId: updated.id,
    documentId: input.documentId,
    unlocked: updated.status === "SUCCEEDED",
    provider: "paypal",
    amountCents: updated.amountCents,
    currency: updated.currency,
    paypal: {
      orderId: order.id ?? null,
      approveUrl: extractPaypalApproveUrl(order.links),
    },
  };
}

export async function finalizeDocumentUnlock(paymentId: string) {
  const finalizedPayment = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new Error("Paiement introuvable.");
    }

    if (!payment.documentId) {
      throw new Error("Aucun document lié au paiement.");
    }

    if (payment.status === "SUCCEEDED" && payment.unlockedAt) {
      return payment;
    }

    const existingSucceeded = await tx.payment.findFirst({
      where: {
        id: { not: payment.id },
        userId: payment.userId,
        documentId: payment.documentId,
        status: "SUCCEEDED",
        unlockedAt: { not: null },
      },
    });

    if (existingSucceeded) {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "CANCELED",
          consumedAt: new Date(),
        },
      });

      return existingSucceeded;
    }

    return tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "SUCCEEDED",
        unlockedAt: payment.unlockedAt ?? new Date(),
        consumedAt: payment.consumedAt ?? new Date(),
      },
    });
  });

  await sendPaymentConfirmationNotification(finalizedPayment);

  return finalizedPayment;
}

export async function isDocumentUnlockedForUser(userId: string, documentId: string): Promise<DocumentAccessSnapshot> {
  const payment = await findSucceededPaymentForDocument(userId, documentId);

  if (!payment) {
    const latestPayment = await prisma.payment.findFirst({
      where: {
        userId,
        documentId,
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return {
      unlocked: false,
      status: latestPayment ? normalizePaymentStatus(latestPayment.status) : null,
      paymentId: latestPayment?.id ?? null,
      provider: latestPayment?.provider === "STRIPE" ? "stripe" : latestPayment?.provider === "PAYPAL" ? "paypal" : null,
    };
  }

  return {
    unlocked: true,
    status: "succeeded",
    paymentId: payment.id,
    provider: payment.provider === "STRIPE" ? "stripe" : "paypal",
  };
}

export async function assertDocumentUnlockedForUser(userId: string, documentId: string) {
  const access = await isDocumentUnlockedForUser(userId, documentId);

  if (!access.unlocked) {
    throw new Error("Paiement requis pour télécharger ce document.");
  }

  return access;
}

function mapStripeIntentStatus(status: string): PaymentStatus {
  switch (status) {
    case "succeeded":
      return "SUCCEEDED";
    case "requires_payment_method":
      return "FAILED";
    case "canceled":
      return "CANCELED";
    default:
      return "REQUIRES_ACTION";
  }
}

export async function processStripeWebhook(rawBody: string, signature: string | null) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret || !signature) {
    return { accepted: false, reason: "Stripe non configuré ou signature absente." };
  }

  const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

  if (!["payment_intent.succeeded", "payment_intent.payment_failed", "payment_intent.canceled"].includes(event.type)) {
    return { accepted: true, ignored: true, eventId: event.id };
  }

  const intent = event.data.object as Stripe.PaymentIntent;
  const paymentId = typeof intent.metadata.paymentId === "string" ? intent.metadata.paymentId : null;

  if (!paymentId) {
    return { accepted: false, reason: "Paiement Stripe sans paymentId." };
  }

  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      providerIntentId: intent.id,
      providerRef: intent.client_secret,
      externalEventId: event.id,
      lastWebhookAt: new Date(),
      status: mapStripeIntentStatus(intent.status),
    },
  });

  if (event.type === "payment_intent.succeeded") {
    await finalizeDocumentUnlock(updated.id);
  }

  return { accepted: true, eventId: event.id, paymentId: updated.id };
}

function verifyPaypalTransmission(headers: Headers, rawBody: string) {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  const transmissionId = headers.get("paypal-transmission-id");
  const transmissionTime = headers.get("paypal-transmission-time");
  const transmissionSig = headers.get("paypal-transmission-sig");

  if (!webhookId || !transmissionId || !transmissionTime || !transmissionSig) {
    return false;
  }

  const secret = process.env.PAYPAL_CLIENT_SECRET ?? "";
  const expected = createHmac("sha256", secret).update(`${transmissionId}|${transmissionTime}|${webhookId}|${rawBody}`).digest("base64");

  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(transmissionSig));
  } catch {
    return false;
  }
}

function mapPaypalEventToStatus(eventType: string): PaymentStatus {
  if (eventType === "PAYMENT.CAPTURE.COMPLETED" || eventType === "CHECKOUT.ORDER.APPROVED") {
    return "SUCCEEDED";
  }

  if (eventType === "PAYMENT.CAPTURE.DENIED") {
    return "FAILED";
  }

  return "REQUIRES_ACTION";
}

export async function processPaypalWebhook(rawBody: string, headers: Headers) {
  if (!verifyPaypalTransmission(headers, rawBody)) {
    return { accepted: false, reason: "Signature PayPal invalide." };
  }

  const payload = JSON.parse(rawBody) as {
    id?: string;
    event_type?: string;
    resource?: {
      id?: string;
      supplementary_data?: {
        related_ids?: {
          order_id?: string;
        };
      };
      custom_id?: string;
    };
  };

  const resourceOrderId = payload.resource?.supplementary_data?.related_ids?.order_id ?? payload.resource?.id ?? null;

  if (!resourceOrderId || !payload.event_type) {
    return { accepted: false, reason: "Payload PayPal incomplet." };
  }

  const payment = await prisma.payment.findFirst({
    where: {
      provider: "PAYPAL",
      OR: [
        { providerOrderId: resourceOrderId },
        { providerRef: resourceOrderId },
      ],
    },
  });

  if (!payment) {
    return { accepted: false, reason: "Paiement PayPal introuvable." };
  }

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: resourceOrderId,
      providerRef: resourceOrderId,
      externalEventId: payload.id,
      lastWebhookAt: new Date(),
      status: mapPaypalEventToStatus(payload.event_type),
    },
  });

  if (payload.event_type === "PAYMENT.CAPTURE.COMPLETED" || payload.event_type === "CHECKOUT.ORDER.APPROVED") {
    await finalizeDocumentUnlock(updated.id);
  }

  return {
    accepted: true,
    eventId: payload.id,
    paymentId: updated.id,
  };
}

export async function capturePaypalOrder(orderId: string, userId: string) {
  const payment = await prisma.payment.findFirst({
    where: {
      userId,
      provider: "PAYPAL",
      providerOrderId: orderId,
    },
  });

  if (!payment) {
    throw new Error("Commande PayPal introuvable.");
  }

  if (payment.status === "SUCCEEDED" && payment.unlockedAt) {
    return finalizeDocumentUnlock(payment.id);
  }

  const controllers = getPaypalControllers();

  if (!controllers) {
    throw new Error("PayPal n'est pas configuré sur le serveur.");
  }

  const response = await controllers.orders.captureOrder({
    id: orderId,
    prefer: "return=representation",
  });

  const result = response.result;
  const nextStatus = result.status === "COMPLETED" ? "SUCCEEDED" : "REQUIRES_ACTION";

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      providerOrderId: result.id,
      providerRef: result.id,
      status: nextStatus,
      lastWebhookAt: new Date(),
    },
  });

  if (nextStatus === "SUCCEEDED") {
    return finalizeDocumentUnlock(payment.id);
  }

  return prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
}
