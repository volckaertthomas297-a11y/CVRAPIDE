import { auth } from "@/auth";
import { jsonCreated, jsonError } from "@/lib/server/route-handler";
import {
  buildCoverLetterTitle,
  createOrUpdateCoverLetter,
  coverLetterDocumentPayloadSchema,
  sanitizeCoverLetterContent,
} from "@/modules/documents";
import { isSameOriginWriteRequest } from "@/modules/shared/server/same-origin";

export async function POST(request: Request) {
  if (!isSameOriginWriteRequest(request)) {
    return jsonError("FORBIDDEN", "Origine de requête invalide", 403);
  }

  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = (await request.json()) as Record<string, unknown>;
  const parsed = coverLetterDocumentPayloadSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "La lettre de motivation est invalide", 422, {
      issues: parsed.error.flatten(),
    });
  }

  const sanitizedContent = sanitizeCoverLetterContent(parsed.data.content);
  const title = parsed.data.title.trim() || buildCoverLetterTitle(sanitizedContent);

  const document = await createOrUpdateCoverLetter({
    userId: session.user.id,
    documentId: parsed.data.documentId,
    title,
    content: sanitizedContent,
  });

  return jsonCreated({
    document: {
      id: document.id,
      title: document.title,
      type: document.type,
      status: document.status,
      updatedAt: document.updatedAt.toISOString(),
      template: null,
      content: document.content,
    },
  });
}
