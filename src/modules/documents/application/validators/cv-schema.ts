import { z } from "zod";

import { createEmptyCvContent } from "@/modules/documents/domain/cv-template";
import type { CvContent, CvSuggestionResponse, CvTemplateSlug } from "@/types/documents";

const textField = (label: string, max = 120) =>
  z
    .string()
    .trim()
    .min(1, `${label} est requis`)
    .max(max, `${label} est trop long`);

const optionalTextField = (label: string, max = 300) =>
  z
    .string()
    .trim()
    .max(max, `${label} est trop long`);

const experienceSchema = z.object({
  company: textField("L'entreprise"),
  role: textField("Le poste"),
  startDate: textField("La date de dÃ©but", 40),
  endDate: optionalTextField("La date de fin", 40),
  summary: textField("Le rÃ©sumÃ©", 500),
});

const educationSchema = z.object({
  institution: textField("L'Ã©tablissement"),
  degree: textField("Le diplÃ´me"),
  startDate: textField("La date de dÃ©but", 40),
  endDate: optionalTextField("La date de fin", 40),
  summary: textField("Le rÃ©sumÃ©", 500),
});

const skillSchema = z
  .string()
  .trim()
  .min(1, "Une compÃ©tence vide n'est pas autorisÃ©e")
  .max(60, "Une compÃ©tence est trop longue");

export const cvContentSchema = z.object({
  firstName: textField("Le prÃ©nom", 80),
  lastName: textField("Le nom", 80),
  experiences: z.array(experienceSchema).min(1, "Ajoutez au moins une expÃ©rience").max(8, "Trop d'expÃ©riences"),
  skills: z.array(skillSchema).min(1, "Ajoutez au moins une compÃ©tence").max(20, "Trop de compÃ©tences"),
  education: z.array(educationSchema).min(1, "Ajoutez au moins une formation").max(8, "Trop de formations"),
});

export const cvSuggestionRequestSchema = z.object({
  template: z.enum(["blank", "modern", "classic", "minimal"]).default("modern"),
  firstName: z.string().trim().max(80).optional().default(""),
  lastName: z.string().trim().max(80).optional().default(""),
  targetRole: z.string().trim().max(120).optional().default(""),
});

export const cvDocumentPayloadSchema = z.object({
  title: z.string().trim().min(3, "Le titre est requis").max(120, "Le titre est trop long"),
  template: z.enum(["blank", "modern", "classic", "minimal"]),
  content: cvContentSchema,
});

export function sanitizeCvContent(content: CvContent): CvContent {
  const empty = createEmptyCvContent();

  return {
    firstName: content.firstName.trim(),
    lastName: content.lastName.trim(),
    experiences: content.experiences.length > 0 ? content.experiences.map((item) => ({
      company: item.company.trim(),
      role: item.role.trim(),
      startDate: item.startDate.trim(),
      endDate: item.endDate.trim(),
      summary: item.summary.trim(),
    })) : empty.experiences,
    skills: content.skills.length > 0 ? content.skills.map((skill) => skill.trim()) : empty.skills,
    education: content.education.length > 0 ? content.education.map((item) => ({
      institution: item.institution.trim(),
      degree: item.degree.trim(),
      startDate: item.startDate.trim(),
      endDate: item.endDate.trim(),
      summary: item.summary.trim(),
    })) : empty.education,
  };
}

export function buildCvDocumentTitle(content: CvContent, template: CvTemplateSlug) {
  const fullName = [content.firstName.trim(), content.lastName.trim()].filter(Boolean).join(" ");
  return fullName ? `CV ${fullName} - ${template}` : `CV ${template}`;
}

export type ValidCvSuggestionRequest = z.infer<typeof cvSuggestionRequestSchema>;
export type ValidCvDocumentPayload = z.infer<typeof cvDocumentPayloadSchema>;
export type ValidCvSuggestionResponse = CvSuggestionResponse;
