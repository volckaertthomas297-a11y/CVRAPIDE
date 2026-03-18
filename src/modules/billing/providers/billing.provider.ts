import type { PaymentProvider, PaymentStatus } from "@prisma/client";

import Stripe from "stripe";
import { CheckoutPaymentIntent, Client, Environment, OrdersController, PaymentsController } from "@paypal/paypal-server-sdk";

import { prisma } from "@/modules/database/client/prisma";

export const DOCUMENT_PRICE_CENTS = 490;
export const DEFAULT_CURRENCY = "EUR";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeApiVersion = "2026-02-25.clover" as const;

export function getStripeClient() {
  if (!stripeSecretKey) {
    return null;
  }

  return new Stripe(stripeSecretKey, {
    apiVersion: stripeApiVersion,
  });
}

export function getStripePublishableKey() {
  return process.env.STRIPE_PUBLISHABLE_KEY ?? null;
}

function getPaypalEnvironment() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return null;
  }

  const isProduction = process.env.NODE_ENV === "production";

  return {
    clientId,
    clientSecret,
    environment: isProduction ? Environment.Production : Environment.Sandbox,
  };
}

export function getPaypalClient() {
  const config = getPaypalEnvironment();

  if (!config) {
    return null;
  }

  return new Client({
    clientCredentialsAuthCredentials: {
      oAuthClientId: config.clientId,
      oAuthClientSecret: config.clientSecret,
    },
    environment: config.environment,
  });
}

export function getPaypalControllers() {
  const client = getPaypalClient();

  if (!client) {
    return null;
  }

  return {
    orders: new OrdersController(client),
    payments: new PaymentsController(client),
  };
}

export function getPaypalWebhookId() {
  return process.env.PAYPAL_WEBHOOK_ID ?? null;
}

export function getAppBaseUrl() {
  return process.env.APP_BASE_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";
}

export function normalizePaymentStatus(status: PaymentStatus) {
  switch (status) {
    case "PENDING":
      return "pending" as const;
    case "REQUIRES_ACTION":
      return "requires_action" as const;
    case "SUCCEEDED":
      return "succeeded" as const;
    case "FAILED":
      return "failed" as const;
    case "CANCELED":
      return "canceled" as const;
    case "REFUNDED":
      return "refunded" as const;
    default:
      return "pending" as const;
  }
}

export function parsePaymentProvider(value: string): PaymentProvider | null {
  if (value === "stripe") {
    return "STRIPE";
  }

  if (value === "paypal") {
    return "PAYPAL";
  }

  return null;
}

export async function findDocumentForBilling(documentId: string, userId: string) {
  return prisma.document.findFirst({
    where: {
      id: documentId,
      userId,
    },
    select: {
      id: true,
      userId: true,
      title: true,
      type: true,
    },
  });
}

export async function findSucceededPaymentForDocument(userId: string, documentId: string) {
  return prisma.payment.findFirst({
    where: {
      userId,
      documentId,
      status: "SUCCEEDED",
      unlockedAt: {
        not: null,
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });
}

export async function findPendingPaymentForDocument(userId: string, documentId: string, provider?: PaymentProvider) {
  return prisma.payment.findFirst({
    where: {
      userId,
      documentId,
      provider,
      status: {
        in: ["PENDING", "REQUIRES_ACTION"],
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });
}



