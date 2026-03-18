import { ZodError } from "zod";

import { jsonCreated, jsonError } from "@/lib/server/route-handler";
import { registerUser, mapRegisterValidationError } from "@/modules/auth/application/use-cases/register-user";
import { AuthError } from "@/modules/auth/domain/errors/auth.errors";

const securityHeaders = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) {
    return false;
  }

  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return jsonError("FORBIDDEN", "Requête refusée", 403, undefined, { headers: securityHeaders });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const user = await registerUser({
      name: typeof body.name === "string" ? body.name : undefined,
      email: typeof body.email === "string" ? body.email : "",
      password: typeof body.password === "string" ? body.password : "",
      confirmPassword: typeof body.confirmPassword === "string" ? body.confirmPassword : "",
    });

    return jsonCreated({ user }, { headers: securityHeaders });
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
