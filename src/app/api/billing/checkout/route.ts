import { auth } from "@/auth";
import { jsonCreated, jsonError } from "@/lib/server/route-handler";
import {
  billingCheckoutSchema,
  createPaypalOrder,
  createStripePaymentIntent,
} from "@/modules/billing";
import { logger } from "@/modules/shared/server/logger";
import { isSameOriginWriteRequest } from "@/modules/shared/server/same-origin";

export async function POST(request: Request) {
  if (!isSameOriginWriteRequest(request)) {
    logger.warn("billing.checkout.rejected", {
      reason: "invalid_origin",
    });

    return jsonError("FORBIDDEN", "Origine de requête invalide", 403);
  }

  const session = await auth();

  if (!session?.user?.id) {
    logger.warn("billing.checkout.rejected", {
      reason: "unauthenticated",
    });

    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = await request.json().catch(() => null);
  const parsed = billingCheckoutSchema.safeParse(body);

  if (!parsed.success) {
    logger.warn("billing.checkout.rejected", {
      reason: "validation_error",
      userId: session.user.id,
    });

    return jsonError("VALIDATION_ERROR", "Données de paiement invalides", 422, {
      issues: parsed.error.flatten(),
    });
  }

  try {
    const data = parsed.data.provider === "stripe"
      ? await createStripePaymentIntent(parsed.data, session.user.id)
      : await createPaypalOrder(parsed.data, session.user.id);

    logger.info("billing.checkout.created", {
      userId: session.user.id,
      provider: parsed.data.provider,
      documentId: parsed.data.documentId,
      paymentId: data.paymentId,
      unlocked: data.unlocked,
    });

    return jsonCreated(data);
  } catch (error) {
    logger.error("billing.checkout.failed", {
      userId: session.user.id,
      error,
    });

    return jsonError(
      "CHECKOUT_ERROR",
      error instanceof Error ? error.message : "Impossible de créer l'intention de paiement",
      400,
    );
  }
}
