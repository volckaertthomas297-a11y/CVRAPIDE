import { auth } from "@/auth";
import { jsonOk, jsonError } from "@/lib/server/route-handler";
import { generateDeterministicCvSuggestions, cvSuggestionRequestSchema } from "@/modules/documents";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = (await request.json()) as Record<string, unknown>;
  const parsed = cvSuggestionRequestSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "La demande de suggestions est invalide", 422, {
      issues: parsed.error.flatten(),
    });
  }

  const suggestion = generateDeterministicCvSuggestions(parsed.data);

  return jsonOk({ suggestion });
}
