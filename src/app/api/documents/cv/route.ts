import { auth } from "@/auth";
import { jsonCreated, jsonError } from "@/lib/server/route-handler";
import { isSameOriginWriteRequest } from "@/modules/shared/server/same-origin";
import {
  buildCvDocumentTitle,
  cvDocumentPayloadSchema,
  sanitizeCvContent,
} from "@/modules/documents/application/validators/cv-schema";
import { upsertCvDocument } from "@/modules/documents/providers/document.provider";

export async function POST(request: Request) {
  if (!isSameOriginWriteRequest(request)) {
    return jsonError("FORBIDDEN", "Origine de requête invalide", 403);
  }

  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = (await request.json()) as Record<string, unknown>;
  const parsed = cvDocumentPayloadSchema.safeParse(body);

  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Le CV est invalide", 422, {
      issues: parsed.error.flatten(),
    });
  }

  const sanitizedContent = sanitizeCvContent(parsed.data.content);
  const title = parsed.data.title.trim() || buildCvDocumentTitle(sanitizedContent, parsed.data.template);

  const document = await upsertCvDocument({
    userId: session.user.id,
    title,
    template: parsed.data.template,
    content: sanitizedContent,
  });

  return jsonCreated({
    document: {
      id: document.id,
      title: document.title,
      type: document.type,
      status: document.status,
      updatedAt: document.updatedAt.toISOString(),
      template: document.template
        ? {
            id: document.template.id,
            slug: document.template.slug,
            name: document.template.name,
          }
        : null,
      content: document.content,
    },
  });
}