export { createDocumentDraft } from "@/modules/documents/use-cases/create-document-draft";
export { listUserDocuments } from "@/modules/documents/application/use-cases/list-user-documents";
export { createOrUpdateCoverLetter } from "@/modules/documents/application/use-cases/create-or-update-cover-letter";
export { exportDocumentPdf } from "@/modules/documents/application/use-cases/export-document-pdf";
export { exportDocumentsZip } from "@/modules/documents/application/use-cases/export-documents-zip";
export { CV_TEMPLATE_OPTIONS, DEFAULT_CV_TEMPLATE, createEmptyCvContent } from "@/modules/documents/domain/cv-template";
export { generateDeterministicCvSuggestions } from "@/modules/documents/application/services/cv-suggestion.service";
export { generateDeterministicCoverLetterSuggestion } from "@/modules/documents/application/services/cover-letter-suggestion.service";
export {
  buildCvDocumentTitle,
  cvContentSchema,
  cvDocumentPayloadSchema,
  sanitizeCvContent,
  cvSuggestionRequestSchema,
} from "@/modules/documents/application/validators/cv-schema";
export {
  buildCoverLetterTitle,
  coverLetterContentSchema,
  coverLetterDocumentPayloadSchema,
  sanitizeCoverLetterContent,
  coverLetterSuggestionRequestSchema,
} from "@/modules/documents/application/validators/cover-letter-schema";
export { ensureCvTemplates, getDocumentByIdForUser, upsertCvDocument, deleteDocumentForUser } from "@/modules/documents/providers/document.provider";