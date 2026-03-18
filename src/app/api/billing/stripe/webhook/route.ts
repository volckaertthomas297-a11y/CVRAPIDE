import { jsonError, jsonOk } from "@/lib/server/route-handler";
import { processStripeWebhook } from "@/modules/billing";
import { logger } from "@/modules/shared/server/logger";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  try {
    const result = await processStripeWebhook(rawBody, signature);

    if (!result.accepted) {
      logger.warn("billing.webhook.stripe.rejected", {
        reason: result.reason ?? "unknown",
      });

      return jsonError("STRIPE_WEBHOOK_REJECTED", result.reason ?? "Webhook Stripe rejeté", 400);
    }

    logger.info("billing.webhook.stripe.accepted", {
      eventId: result.eventId ?? null,
      paymentId: result.paymentId ?? null,
      ignored: result.ignored ?? false,
    });

    return jsonOk(result);
  } catch (error) {
    logger.error("billing.webhook.stripe.failed", { error });

    return jsonError(
      "STRIPE_WEBHOOK_ERROR",
      error instanceof Error ? error.message : "Erreur lors du traitement du webhook Stripe",
      400,
    );
  }
}
