import type { CoverLetterContent, CoverLetterSuggestionResponse } from "@/types/documents";

function normalizeName(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function buildParagraphs(input: {
  fullName: string;
  company: string;
  targetRole: string;
  personalInfo: string;
}) {
  const profileSentence = input.personalInfo
    ? `Mon parcours se distingue par ${input.personalInfo}.`
    : "Mon parcours m'a permis de développer une approche rigoureuse, collaborative et orientée résultats.";

  return [
    `Madame, Monsieur,`,
    `Je vous adresse ma candidature pour le poste de ${input.targetRole} au sein de ${input.company}. Convaincu${input.fullName.endsWith("e") ? "e" : ""} de pouvoir contribuer rapidement à vos priorités, je souhaite mettre mes compétences au service de votre équipe.`,
    `${profileSentence} Cette base me permet d'aborder les enjeux du poste avec méthode, autonomie et sens des responsabilités.`,
    `Je suis particulièrement attiré${input.fullName.endsWith("e") ? "e" : ""} par ${input.company} pour la qualité de ses projets et l'impact concret que peut avoir une collaboration exigeante et durable.`,
    `Je serais ravi${input.fullName.endsWith("e") ? "e" : ""} d'échanger avec vous afin de détailler ma motivation et la valeur que je pourrais apporter à ${input.company}.`,
    `Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.`,
    input.fullName,
  ];
}

export function generateDeterministicCoverLetterSuggestion(input: {
  company: string;
  targetRole: string;
  personalInfo: string;
  fullName: string;
  email: string;
}): CoverLetterSuggestionResponse {
  const fullName = normalizeName(input.fullName) || "Alex Martin";

  const content: CoverLetterContent = {
    fullName,
    email: input.email.trim().toLowerCase() || "alex.martin@example.com",
    company: input.company.trim(),
    targetRole: input.targetRole.trim(),
    personalInfo: input.personalInfo.trim(),
    generatedLetter: buildParagraphs({
      fullName,
      company: input.company.trim(),
      targetRole: input.targetRole.trim(),
      personalInfo: input.personalInfo.trim(),
    }).join("\n\n"),
  };

  return {
    title: `Lettre ${content.targetRole} - ${content.company}`,
    content,
  };
}
