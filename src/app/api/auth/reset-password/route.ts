import { ZodError } from "zod";

import { jsonError, jsonOk } from "@/lib/server/route-handler";
import { mapRegisterValidationError, resetPassword } from "@/modules/auth/application/use-cases/register-user";
import { AuthError } from "@/modules/auth/domain/errors/auth.errors";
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
    return jsonError("FORBIDDEN", "Origine de requête invalide", 403, undefined, { headers: securityHeaders });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    await resetPassword({
      email: typeof body.email === "string" ? body.email : "",
      token: typeof body.token === "string" ? body.token : "",
      password: typeof body.password === "string" ? body.password : "",
      confirmPassword: typeof body.confirmPassword === "string" ? body.confirmPassword : "",
    });

    return jsonOk({ message: "Votre mot de passe a bien été réinitialisé. Vous pouvez maintenant vous connecter." }, { headers: securityHeaders });
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError("VALIDATION_ERROR", "Le formulaire est invalide", 422, { fieldErrors: mapRegisterValidationError(error) }, { headers: securityHeaders });
    }

    if (error instanceof AuthError) {
      return jsonError(error.code, error.message, error.status, undefined, { headers: securityHeaders });
    }

    return jsonError("INTERNAL_SERVER_ERROR", "Une erreur interne est survenue", 500, undefined, { headers: securityHeaders });
  }
}
