import { createEmptyCvContent, DEFAULT_CV_TEMPLATE } from "@/modules/documents/domain/cv-template";
import type { CvContent, CvSuggestionResponse, CvTemplateSlug } from "@/types/documents";

function capitalize(value: string) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function buildName(firstName: string, lastName: string) {
  const safeFirstName = capitalize(firstName.trim()) || "Alex";
  const safeLastName = lastName.trim().toUpperCase() || "Martin";
  return { safeFirstName, safeLastName };
}

function roleByTemplate(template: CvTemplateSlug, targetRole: string) {
  const normalized = targetRole.trim();
  if (normalized) return normalized;

  switch (template) {
    case "classic":
      return "Assistant administratif";
    case "minimal":
      return "ChargÃ© de projet digital";
    case "blank":
      return "Consultant polyvalent";
    case "modern":
    default:
      return "DÃ©veloppeur full-stack";
  }
}

function suggestionByTemplate(template: CvTemplateSlug, firstName: string, lastName: string, targetRole: string): CvSuggestionResponse {
  const { safeFirstName, safeLastName } = buildName(firstName, lastName);
  const role = roleByTemplate(template, targetRole);
  const base = createEmptyCvContent();

  const content: CvContent = {
    ...base,
    firstName: safeFirstName,
    lastName: safeLastName,
    experiences: [
      {
        company: template === "classic" ? "Groupe Horizon" : template === "minimal" ? "Studio Nova" : "TechNova",
        role,
        startDate: "2022",
        endDate: "Aujourd'hui",
        summary:
          template === "classic"
            ? `Coordination des opÃ©rations, suivi des prioritÃ©s et amÃ©lioration continue pour renforcer la qualitÃ© de service.`
            : template === "minimal"
              ? `Pilotage de projets transverses, priorisation des besoins et livraison d'initiatives Ã  forte valeur ajoutÃ©e.`
              : `Conception de solutions numÃ©riques, amÃ©lioration de l'expÃ©rience utilisateur et collaboration Ã©troite avec les Ã©quipes produit.`,
      },
      {
        company: template === "blank" ? "Atelier Central" : "Cap Digital",
        role: template === "blank" ? "Chef de mission" : "Consultant",
        startDate: "2020",
        endDate: "2022",
        summary:
          `Analyse des besoins, rÃ©daction de livrables clairs et accompagnement des parties prenantes sur les actions prioritaires.`,
      },
    ],
    skills:
      template === "classic"
        ? ["Organisation", "Communication", "Gestion de planning", "Suite bureautique"]
        : template === "minimal"
          ? ["Gestion de projet", "Priorisation", "Ateliers produit", "Reporting"]
          : ["TypeScript", "React", "API REST", "Conception produit"],
    education: [
      {
        institution: template === "classic" ? "Institut SupÃ©rieur de Gestion" : "Ã‰cole NumÃ©rique EuropÃ©enne",
        degree: template === "classic" ? "Licence administration des organisations" : "Master stratÃ©gie digitale",
        startDate: "2017",
        endDate: "2020",
        summary: `Formation orientÃ©e pratique avec mise en Å“uvre de projets, analyses structurÃ©es et travail collaboratif.`,
      },
    ],
  };

  return {
    title: `CV ${safeFirstName} ${safeLastName} - ${template === "blank" ? DEFAULT_CV_TEMPLATE : template}`,
    template: template === "blank" ? DEFAULT_CV_TEMPLATE : template,
    content,
  };
}

export function generateDeterministicCvSuggestions(input: {
  template: CvTemplateSlug;
  firstName: string;
  lastName: string;
  targetRole: string;
}) {
  return suggestionByTemplate(input.template, input.firstName, input.lastName, input.targetRole);
}
