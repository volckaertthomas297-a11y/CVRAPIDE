import { createDocument } from "@/modules/documents/providers/document.provider";
import type { CoverLetterContent, CvContent, DocumentType } from "@/types/documents";

export async function createDocumentDraft(input: {
  userId: string;
  title: string;
  type: DocumentType;
  template?: "blank" | "modern" | "classic" | "minimal";
  content?: CvContent | CoverLetterContent | null;
}) {
  return createDocument({
    userId: input.userId,
    title: input.title,
    type: input.type,
    template: input.template,
    content: input.content,
  });
}
