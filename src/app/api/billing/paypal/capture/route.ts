import { auth } from "@/auth";
import { jsonError, jsonOk } from "@/lib/server/route-handler";
import { capturePaypalOrder, paypalCaptureSchema } from "@/modules/billing";
import { isSameOriginWriteRequest } from "@/modules/shared/server/same-origin";

export async function POST(request: Request) {
  if (!isSameOriginWriteRequest(request)) {
    return jsonError("FORBIDDEN", "Origine de requête invalide", 403);
  }

  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = await request.json().catch(() => null);
  const parsed = paypalCaptureSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Commande PayPal invalide", 422, {
      issues: parsed.error.flatten(),
    });
  }

  try {
    const payment = await capturePaypalOrder(parsed.data.orderId, session.user.id);
    return jsonOk({
      paymentId: payment.id,
      status: payment.status,
      unlockedAt: payment.unlockedAt,
    });
  } catch (error) {
    return jsonError(
      "PAYPAL_CAPTURE_ERROR",
      error instanceof Error ? error.message : "Impossible de capturer la commande PayPal",
      400,
    );
  }
}

