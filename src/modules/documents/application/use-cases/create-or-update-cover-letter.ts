import { saveCoverLetterDocument } from "@/modules/documents/providers/document.provider";
import type { CoverLetterContent } from "@/types/documents";

export async function createOrUpdateCoverLetter(input: {
  userId: string;
  documentId?: string;
  title: string;
  content: CoverLetterContent;
}) {
  return saveCoverLetterDocument(input);
}
