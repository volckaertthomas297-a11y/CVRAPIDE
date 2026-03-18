import { z } from "zod";

import type { CoverLetterContent, CoverLetterSuggestionResponse } from "@/types/documents";

const textField = (label: string, max = 160) =>
  z
    .string()
    .trim()
    .min(1, `${label} est requis`)
    .max(max, `${label} est trop long`);

const optionalTextField = (label: string, max = 500) =>
  z
    .string()
    .trim()
    .max(max, `${label} est trop long`)
    .default("");

export const coverLetterContentSchema = z.object({
  fullName: textField("Le nom complet", 120),
  email: z.string().trim().email("L'email est invalide").max(160, "L'email est trop long"),
  company: textField("L'entreprise", 120),
  targetRole: textField("Le poste souhaité", 120),
  personalInfo: optionalTextField("Les informations personnelles", 1000),
  generatedLetter: textField("La lettre générée", 4000),
});

export const coverLetterSuggestionRequestSchema = z.object({
  company: textField("L'entreprise", 120),
  targetRole: textField("Le poste souhaité", 120),
  personalInfo: optionalTextField("Les informations personnelles", 1000),
  fullName: optionalTextField("Le nom complet", 120),
  email: z.string().trim().email("L'email est invalide").max(160, "L'email est trop long").optional().default(""),
});

export const coverLetterDocumentPayloadSchema = z.object({
  documentId: z.string().trim().min(1).optional(),
  title: z.string().trim().min(3, "Le titre est requis").max(160, "Le titre est trop long"),
  content: coverLetterContentSchema,
});

export function sanitizeCoverLetterContent(content: CoverLetterContent): CoverLetterContent {
  return {
    fullName: content.fullName.trim(),
    email: content.email.trim(),
    company: content.company.trim(),
    targetRole: content.targetRole.trim(),
    personalInfo: content.personalInfo.trim(),
    generatedLetter: content.generatedLetter.trim(),
  };
}

export function buildCoverLetterTitle(content: Pick<CoverLetterContent, "company" | "targetRole" | "fullName">) {
  const role = content.targetRole.trim();
  const company = content.company.trim();
  const fullName = content.fullName.trim();

  if (role && company) {
    return `Lettre ${role} - ${company}`;
  }

  if (company) {
    return `Lettre de motivation - ${company}`;
  }

  if (fullName) {
    return `Lettre de motivation - ${fullName}`;
  }

  return "Lettre de motivation";
}

export type ValidCoverLetterDocumentPayload = z.infer<typeof coverLetterDocumentPayloadSchema>;
export type ValidCoverLetterSuggestionRequest = z.infer<typeof coverLetterSuggestionRequestSchema>;
export type ValidCoverLetterSuggestionResponse = CoverLetterSuggestionResponse;
