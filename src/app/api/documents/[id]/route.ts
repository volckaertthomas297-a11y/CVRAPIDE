import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { jsonError } from "@/lib/server/route-handler";
import { exportDocumentsZip } from "@/modules/documents";
import { isSameOriginWriteRequest } from "@/modules/shared/server/same-origin";
import type { BulkPdfExportPayload } from "@/types/documents";

export async function POST(request: Request) {
  if (!isSameOriginWriteRequest(request)) {
    return jsonError("FORBIDDEN", "Origine de requête invalide", 403);
  }

  const session = await auth();

  if (!session?.user?.id) {
    return jsonError("UNAUTHORIZED", "Authentification requise", 401);
  }

  const body = (await request.json()) as Partial<BulkPdfExportPayload>;
  const ids = Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === "string") : [];

  if (ids.length === 0) {
    return jsonError("VALIDATION_ERROR", "Sélectionnez au moins un document", 422);
  }

  try {
    const exported = await exportDocumentsZip(ids, session.user.id);

    return new NextResponse(new Uint8Array(exported.zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${exported.filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "same-origin",
      },
    });
  } catch (error) {
    return jsonError(
      "EXPORT_ERROR",
      error instanceof Error ? error.message : "Impossible de générer l'archive ZIP",
      403,
    );
  }
}
