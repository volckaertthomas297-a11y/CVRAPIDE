import { jsonError, jsonOk } from "@/lib/server/route-handler";
import { processPaypalWebhook } from "@/modules/billing";
import { logger } from "@/modules/shared/server/logger";

export async function POST(request: Request) {
  const rawBody = await request.text();

  try {
    const result = await processPaypalWebhook(rawBody, request.headers);

    if (!result.accepted) {
      logger.warn("billing.webhook.paypal.rejected", {
        reason: result.reason ?? "unknown",
      });

      return jsonError("PAYPAL_WEBHOOK_REJECTED", result.reason ?? "Webhook PayPal rejeté", 400);
    }

    logger.info("billing.webhook.paypal.accepted", {
      eventId: result.eventId ?? null,
      paymentId: result.paymentId ?? null,
    });

    return jsonOk(result);
  } catch (error) {
    logger.error("billing.webhook.paypal.failed", { error });

    return jsonError(
      "PAYPAL_WEBHOOK_ERROR",
      error instanceof Error ? error.message : "Erreur lors du traitement du webhook PayPal",
      400,
    );
  }
}
