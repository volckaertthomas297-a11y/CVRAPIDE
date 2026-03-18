import type { CvContent, CvTemplateOption, CvTemplateSlug } from "@/types/documents";

export const CV_TEMPLATE_OPTIONS: CvTemplateOption[] = [
  {
    id: "blank",
    slug: "blank",
    name: "Partir de zÃ©ro",
    description: "Commencez avec un CV vide et complÃ©tez chaque section manuellement.",
    isBlank: true,
  },
  {
    id: "modern",
    slug: "modern",
    name: "Moderne",
    description: "Mise en page dynamique avec sections marquÃ©es et hiÃ©rarchie visuelle claire.",
    isBlank: false,
  },
  {
    id: "classic",
    slug: "classic",
    name: "Classique",
    description: "PrÃ©sentation sobre et professionnelle adaptÃ©e aux candidatures traditionnelles.",
    isBlank: false,
  },
  {
    id: "minimal",
    slug: "minimal",
    name: "Minimal",
    description: "Design Ã©purÃ© centrÃ© sur le contenu et la lisibilitÃ© sur mobile comme desktop.",
    isBlank: false,
  },
];

export const DEFAULT_CV_TEMPLATE: CvTemplateSlug = "modern";

export function createEmptyCvContent(): CvContent {
  return {
    firstName: "",
    lastName: "",
    experiences: [
      {
        company: "",
        role: "",
        startDate: "",
        endDate: "",
        summary: "",
      },
    ],
    skills: [""],
    education: [
      {
        institution: "",
        degree: "",
        startDate: "",
        endDate: "",
        summary: "",
      },
    ],
  };
}

export function isCvTemplateSlug(value: string): value is CvTemplateSlug {
  return CV_TEMPLATE_OPTIONS.some((template) => template.slug === value);
}

export function getCvTemplateOption(template: CvTemplateSlug) {
  return CV_TEMPLATE_OPTIONS.find((item) => item.slug === template) ?? CV_TEMPLATE_OPTIONS[1];
}
