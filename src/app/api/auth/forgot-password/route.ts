import { ZodError } from "zod";

import { jsonError, jsonOk } from "@/lib/server/route-handler";
import { mapRegisterValidationError, requestPasswordReset } from "@/modules/auth/application/use-cases/register-user";
import { logger } from "@/modules/shared/server/logger";
import { isSameOriginWriteRequest } from "@/modules/shared/server/same-origin";

const securityHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

export async function POST(request: Request) {
  if (!isSameOriginWriteRequest(request)) {
    logger.warn("auth.password_reset.request.rejected", {
      reason: "invalid_origin",
    });

    return jsonError("FORBIDDEN", "Origine de requête invalide", 403, undefined, { headers: securityHeaders });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email : "";

    await requestPasswordReset({
      email,
    });

    logger.info("auth.password_reset.request.accepted", {
      email,
    });

    return jsonOk(
      {
        message: "Si un compte existe avec cette adresse, vous allez recevoir un email de réinitialisation dans quelques instants.",
      },
      { headers: securityHeaders },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError("VALIDATION_ERROR", "Le formulaire est invalide", 422, { fieldErrors: mapRegisterValidationError(error) }, { headers: securityHeaders });
    }

    logger.error("auth.password_reset.request.failed", { error });
    return jsonError("INTERNAL_SERVER_ERROR", "Une erreur interne est survenue", 500, undefined, { headers: securityHeaders });
  }
}
