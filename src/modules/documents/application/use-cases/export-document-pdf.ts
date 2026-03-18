import { appConfig } from "@/modules/shared/core/config/app.config";
import { getUserEmailByDocumentId, getDocumentByIdForUser, listDocumentsByUserId } from "@/modules/documents/providers/document.provider";
import { renderDocumentPdf } from "@/modules/documents/application/services/pdf-renderer.service";

import type { DocumentSummary } from "@/types/documents";

import JSZip from "jszip";

function slugifyFilenamePart(value: string) {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_\s]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();

  return normalized || "document";
}

function buildBaseFilename(document: DocumentSummary) {
  const typePart = document.type === "CV" ? "cv" : "lettre";
  return `${typePart}-${slugifyFilenamePart(document.title)}`;
}

export function buildPdfFilename(document: DocumentSummary) {
  return `${buildBaseFilename(document)}.pdf`;
}

async function notifyPdfReady(document: DocumentSummary) {
  const email = await getUserEmailByDocumentId(document.id);

  if (!email) {
    return;
  }

  const { sendPdfReadyEmail } = await import("@/modules/shared/emails/transactional-email.service");

  await sendPdfReadyEmail({
    email,
    documentTitle: document.title,
    documentUrl: `${appConfig.url}/documents/${document.id}`,
  });
}

export async function exportDocumentPdf(documentId: string, userId: string) {
  const document = await getDocumentByIdForUser(documentId, userId);

  if (!document) {
    return null;
  }

  if (!document.access.unlocked) {
    throw new Error("Paiement requis pour télécharger ce document.");
  }

  const pdfBuffer = await renderDocumentPdf(document);
  await notifyPdfReady(document);

  return {
    document,
    filename: buildPdfFilename(document),
    pdfBuffer,
  };
}

export async function exportDocumentsZip(documentIds: string[], userId: string) {
  const uniqueDocumentIds = [...new Set(documentIds.map((id) => id.trim()).filter(Boolean))];

  if (uniqueDocumentIds.length === 0) {
    throw new Error("Aucun document sélectionné pour l'export.");
  }

  const availableDocuments = await listDocumentsByUserId(userId);
  const documentMap = new Map(availableDocuments.map((document) => [document.id, document]));

  const resolvedDocuments = uniqueDocumentIds.map((documentId) => documentMap.get(documentId)).filter(Boolean) as DocumentSummary[];

  if (resolvedDocuments.length !== uniqueDocumentIds.length) {
    throw new Error("Un ou plusieurs documents sont introuvables ou non autorisés.");
  }

  const unpaidDocuments = resolvedDocuments.filter((document) => !document.access.unlocked);

  if (unpaidDocuments.length > 0) {
    throw new Error("Tous les documents sélectionnés doivent être payés avant l'export ZIP.");
  }

  const zip = new JSZip();

  await Promise.all(
    resolvedDocuments.map(async (document, index) => {
      const freshDocument = await getDocumentByIdForUser(document.id, userId);

      if (!freshDocument) {
        throw new Error("Un ou plusieurs documents sont introuvables ou non autorisés.");
      }

      if (!freshDocument.access.unlocked) {
        throw new Error("Tous les documents sélectionnés doivent être payés avant l'export ZIP.");
      }

      const pdfBuffer = await renderDocumentPdf(freshDocument);
      const filename = `${String(index + 1).padStart(2, "0")}-${buildPdfFilename(freshDocument)}`;
      zip.file(filename, pdfBuffer);
    }),
  );

  const zipBuffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return {
    filename: `cvflash-export-${new Date().toISOString().slice(0, 10)}.zip`,
    zipBuffer,
    documents: resolvedDocuments,
  };
}