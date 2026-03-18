import { jsonCreated, jsonError, jsonOk } from "@/lib/server/route-handler";
import { auth } from "@/auth";
import { createDocumentDraft, listUserDocuments } from "@/modules/documents";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const documents = await listUserDocuments(session.user.id);
  return jsonOk({ documents });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = (await request.json()) as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const type = body.type === "COVER_LETTER" ? "COVER_LETTER" : "CV";

  if (!title) {
    return jsonError("VALIDATION_ERROR", "Le titre est requis", 422);
  }

  const document = await createDocumentDraft({
    userId: session.user.id,
    title,
    type,
  });

  return jsonCreated({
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
    content: document.content ?? null,
  });
}
