export type DocumentType = "CV" | "COVER_LETTER";
export type DocumentStatus = "DRAFT" | "GENERATED" | "ARCHIVED";
export type CvTemplateSlug = "blank" | "modern" | "classic" | "minimal";
export type BillingProvider = "stripe" | "paypal";
export type BillingStatus = "pending" | "requires_action" | "succeeded" | "failed" | "canceled" | "refunded";

export type CvExperience = {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  summary: string;
};

export type CvEducation = {
  institution: string;
  degree: string;
  startDate: string;
  endDate: string;
  summary: string;
};

export type CvContent = {
  firstName: string;
  lastName: string;
  experiences: CvExperience[];
  skills: string[];
  education: CvEducation[];
};

export type CoverLetterContent = {
  fullName: string;
  email: string;
  company: string;
  targetRole: string;
  personalInfo: string;
  generatedLetter: string;
};

export type DocumentTemplate = {
  id: string;
  slug: string;
  name: string;
};

export type CvTemplateOption = DocumentTemplate & {
  description: string;
  isBlank: boolean;
};
export type DocumentAccess = {
  unlocked: boolean;
  status: BillingStatus | null;
  paymentId: string | null;
  provider: BillingProvider | null;
};

export type DocumentSummary = {
  id: string;
  title: string;
  type: DocumentType;
  status: DocumentStatus;
  updatedAt: string;
  template: DocumentTemplate | null;
  content: CvContent | CoverLetterContent | null;
  access: DocumentAccess;
};

export type BulkPdfExportPayload = {
  ids: string[];
};

export type CvSuggestionResponse = {
  title: string;
  template: CvTemplateSlug;
  content: CvContent;
};

export type CoverLetterSuggestionResponse = {
  title: string;
  content: CoverLetterContent;
};


