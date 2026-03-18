import type { DocumentSummary } from "@/types/documents";

import { listDocumentsByUserId } from "@/modules/documents/providers/document.provider";

export async function listUserDocuments(userId: string): Promise<DocumentSummary[]> {
  return listDocumentsByUserId(userId);
}
