"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { CV_TEMPLATE_OPTIONS, DEFAULT_CV_TEMPLATE, createEmptyCvContent } from "@/modules/documents/domain/cv-template";
import type { CvContent, CvEducation, CvExperience, CvTemplateSlug } from "@/types/documents";

type SaveState = "idle" | "saving" | "saved" | "error";
type SuggestionState = "idle" | "loading" | "error";

type BuilderErrors = {
  title?: string;
  firstName?: string;
  lastName?: string;
  experiences?: string;
  skills?: string;
  education?: string;
};

function createExperience(): CvExperience {
  return {
    company: "",
    role: "",
    startDate: "",
    endDate: "",
    summary: "",
  };
}

function createEducation(): CvEducation {
  return {
    institution: "",
    degree: "",
    startDate: "",
    endDate: "",
    summary: "",
  };
}

function buildInitialTitle(content: CvContent) {
  const name = [content.firstName, content.lastName].filter(Boolean).join(" ").trim();
  return name ? `CV ${name}` : "Mon CV";
}

function sanitizeClientContent(content: CvContent): CvContent {
  return {
    firstName: content.firstName.trim(),
    lastName: content.lastName.trim(),
    experiences: content.experiences.map((item) => ({
      company: item.company.trim(),
      role: item.role.trim(),
      startDate: item.startDate.trim(),
      endDate: item.endDate.trim(),
      summary: item.summary.trim(),
    })),
    skills: content.skills.map((skill) => skill.trim()),
    education: content.education.map((item) => ({
      institution: item.institution.trim(),
      degree: item.degree.trim(),
      startDate: item.startDate.trim(),
      endDate: item.endDate.trim(),
      summary: item.summary.trim(),
    })),
  };
}

function validateBuilder(title: string, content: CvContent): BuilderErrors {
  const sanitized = sanitizeClientContent(content);
  const errors: BuilderErrors = {};

  if (title.trim().length < 3) {
    errors.title = "Le titre doit contenir au moins 3 caractères.";
  }

  if (sanitized.firstName.length < 2) {
    errors.firstName = "Le prénom doit contenir au moins 2 caractères.";
  }

  if (sanitized.lastName.length < 2) {
    errors.lastName = "Le nom doit contenir au moins 2 caractères.";
  }

  if (sanitized.experiences.length === 0 || sanitized.experiences.some((item) => !item.company || !item.role || !item.startDate || !item.summary)) {
    errors.experiences = "Chaque expérience doit inclure entreprise, poste, début et résumé.";
  }

  const filledSkills = sanitized.skills.filter(Boolean);
  if (filledSkills.length === 0) {
    errors.skills = "Ajoutez au moins une compétence valide.";
  }

  if (sanitized.education.length === 0 || sanitized.education.some((item) => !item.institution || !item.degree || !item.startDate || !item.summary)) {
    errors.education = "Chaque formation doit inclure établissement, diplôme, début et résumé.";
  }

  return errors;
}

function Field({ label, value, onChange, placeholder, error }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  error?: string;
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={120} />
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}

export function CvBuilder() {
  const router = useRouter();
  const [template, setTemplate] = useState<CvTemplateSlug>(DEFAULT_CV_TEMPLATE);
  const [content, setContent] = useState<CvContent>(createEmptyCvContent());
  const [title, setTitle] = useState(buildInitialTitle(createEmptyCvContent()));
  const [targetRole, setTargetRole] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [suggestionState, setSuggestionState] = useState<SuggestionState>("idle");
  const [serverMessage, setServerMessage] = useState<string>("");
  const [errors, setErrors] = useState<BuilderErrors>({});

  const selectedTemplate = useMemo(
    () => CV_TEMPLATE_OPTIONS.find((item) => item.slug === template) ?? CV_TEMPLATE_OPTIONS[1],
    [template],
  );

  const fullName = [content.firstName.trim(), content.lastName.trim()].filter(Boolean).join(" ");

  function updateExperience(index: number, field: keyof CvExperience, value: string) {
    setContent((current) => ({
      ...current,
      experiences: current.experiences.map((item, currentIndex) =>
        currentIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function updateEducation(index: number, field: keyof CvEducation, value: string) {
    setContent((current) => ({
      ...current,
      education: current.education.map((item, currentIndex) =>
        currentIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function updateSkill(index: number, value: string) {
    setContent((current) => ({
      ...current,
      skills: current.skills.map((item, currentIndex) => (currentIndex === index ? value : item)),
    }));
  }

  async function handleSuggestion() {
    setSuggestionState("loading");
    setServerMessage("");

    try {
      const response = await fetch("/api/documents/cv/suggestions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          template,
          firstName: content.firstName,
          lastName: content.lastName,
          targetRole,
        }),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: {
          suggestion?: {
            title: string;
            template: CvTemplateSlug;
            content: CvContent;
          };
        };
        error?: { message?: string };
      };

      if (!response.ok || !payload.data?.suggestion) {
        throw new Error(payload.error?.message ?? "Impossible de générer les suggestions.");
      }

      setTemplate(payload.data.suggestion.template);
      setTitle(payload.data.suggestion.title);
      setContent(payload.data.suggestion.content);
      setSuggestionState("idle");
      setErrors({});
      setServerMessage("Suggestions appliquées avec succès.");
    } catch (error) {
      setSuggestionState("error");
      setServerMessage(error instanceof Error ? error.message : "Erreur inattendue.");
    }
  }

  async function handleSave() {
    const nextErrors = validateBuilder(title, content);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setSaveState("error");
      setServerMessage("Veuillez corriger les champs du formulaire avant de sauvegarder.");
      return;
    }

    setSaveState("saving");
    setServerMessage("");

    try {
      const response = await fetch("/api/documents/cv", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          template,
          content: sanitizeClientContent(content),
        }),
      });

      const payload = (await response.json()) as {
        success?: boolean;
        data?: { document?: { id: string } };
        error?: { message?: string };
      };

      if (!response.ok || !payload.data?.document?.id) {
        throw new Error(payload.error?.message ?? "Impossible de sauvegarder le CV.");
      }

      setSaveState("saved");
      setServerMessage("CV sauvegardé dans votre dashboard.");
      router.push("/documents");
      router.refresh();
    } catch (error) {
      setSaveState("error");
      setServerMessage(error instanceof Error ? error.message : "Erreur inattendue.");
    }
  }

  return (
    <div className="cv-builder-page">
      <section className="card builder-panel">
        <div className="builder-header">
          <div>
            <span className="badge">Générateur de CV</span>
            <h1>Créer un CV</h1>
            <p className="muted">Remplissez votre profil, appliquez des suggestions IA simulées et visualisez le rendu en temps réel.</p>
          </div>
          <div className="builder-actions">
            <button type="button" className="secondary-button" onClick={handleSuggestion} disabled={suggestionState === "loading"}>
              {suggestionState === "loading" ? "Génération..." : "Pré-remplir avec l'IA simulée"}
            </button>
            <button type="button" className="primary-button" onClick={handleSave} disabled={saveState === "saving"}>
              {saveState === "saving" ? "Sauvegarde..." : "Sauvegarder le CV"}
            </button>
          </div>
        </div>

        <div className="form-grid">
          <Field label="Titre du document" value={title} onChange={setTitle} placeholder="Ex. CV Marie Dupont" error={errors.title} />
          <label className="form-field">
            <span>Template</span>
            <select value={template} onChange={(event) => setTemplate(event.target.value as CvTemplateSlug)}>
              {CV_TEMPLATE_OPTIONS.map((option) => (
                <option key={option.slug} value={option.slug}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
          <Field label="Prénom" value={content.firstName} onChange={(value) => setContent((current) => ({ ...current, firstName: value }))} placeholder="Prénom" error={errors.firstName} />
          <Field label="Nom" value={content.lastName} onChange={(value) => setContent((current) => ({ ...current, lastName: value }))} placeholder="Nom" error={errors.lastName} />
          <Field label="Poste ciblé pour les suggestions" value={targetRole} onChange={setTargetRole} placeholder="Ex. Product Designer" />
        </div>

        <section className="builder-section">
          <div className="section-header">
            <h2>Expériences</h2>
            <button type="button" className="text-button" onClick={() => setContent((current) => ({ ...current, experiences: [...current.experiences, createExperience()] }))}>
              Ajouter
            </button>
          </div>
          {content.experiences.map((experience, index) => (
            <div key={`experience-${index}`} className="nested-card">
              <div className="nested-grid">
                <Field label="Entreprise" value={experience.company} onChange={(value) => updateExperience(index, "company", value)} placeholder="Entreprise" />
                <Field label="Poste" value={experience.role} onChange={(value) => updateExperience(index, "role", value)} placeholder="Poste" />
                <Field label="Début" value={experience.startDate} onChange={(value) => updateExperience(index, "startDate", value)} placeholder="2022" />
                <Field label="Fin" value={experience.endDate} onChange={(value) => updateExperience(index, "endDate", value)} placeholder="Aujourd'hui" />
              </div>
              <label className="form-field">
                <span>Résumé</span>
                <textarea value={experience.summary} onChange={(event) => updateExperience(index, "summary", event.target.value)} placeholder="Décrivez vos missions et résultats" maxLength={500} rows={4} />
              </label>
              {content.experiences.length > 1 ? (
                <button type="button" className="danger-button" onClick={() => setContent((current) => ({ ...current, experiences: current.experiences.filter((_, currentIndex) => currentIndex !== index) }))}>
                  Supprimer cette expérience
                </button>
              ) : null}
            </div>
          ))}
          {errors.experiences ? <small className="field-error">{errors.experiences}</small> : null}
        </section>

        <section className="builder-section">
          <div className="section-header">
            <h2>Compétences</h2>
            <button type="button" className="text-button" onClick={() => setContent((current) => ({ ...current, skills: [...current.skills, ""] }))}>
              Ajouter
            </button>
          </div>
          <div className="skills-grid">
            {content.skills.map((skill, index) => (
              <div key={`skill-${index}`} className="skill-row">
                <input value={skill} onChange={(event) => updateSkill(index, event.target.value)} placeholder="Compétence" maxLength={60} />
                {content.skills.length > 1 ? (
                  <button type="button" className="danger-button compact-button" onClick={() => setContent((current) => ({ ...current, skills: current.skills.filter((_, currentIndex) => currentIndex !== index) }))}>
                    Retirer
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          {errors.skills ? <small className="field-error">{errors.skills}</small> : null}
        </section>

        <section className="builder-section">
          <div className="section-header">
            <h2>Formation</h2>
            <button type="button" className="text-button" onClick={() => setContent((current) => ({ ...current, education: [...current.education, createEducation()] }))}>
              Ajouter
            </button>
          </div>
          {content.education.map((educationItem, index) => (
            <div key={`education-${index}`} className="nested-card">
              <div className="nested-grid">
                <Field label="Établissement" value={educationItem.institution} onChange={(value) => updateEducation(index, "institution", value)} placeholder="École ou université" />
                <Field label="Diplôme" value={educationItem.degree} onChange={(value) => updateEducation(index, "degree", value)} placeholder="Diplôme" />
                <Field label="Début" value={educationItem.startDate} onChange={(value) => updateEducation(index, "startDate", value)} placeholder="2019" />
                <Field label="Fin" value={educationItem.endDate} onChange={(value) => updateEducation(index, "endDate", value)} placeholder="2021" />
              </div>
              <label className="form-field">
                <span>Résumé</span>
                <textarea value={educationItem.summary} onChange={(event) => updateEducation(index, "summary", event.target.value)} placeholder="Précisez la spécialisation ou les acquis" maxLength={500} rows={4} />
              </label>
              {content.education.length > 1 ? (
                <button type="button" className="danger-button" onClick={() => setContent((current) => ({ ...current, education: current.education.filter((_, currentIndex) => currentIndex !== index) }))}>
                  Supprimer cette formation
                </button>
              ) : null}
            </div>
          ))}
          {errors.education ? <small className="field-error">{errors.education}</small> : null}
        </section>

        {serverMessage ? <p className={saveState === "error" || suggestionState === "error" ? "field-error" : "success-message"}>{serverMessage}</p> : null}
      </section>

      <section className={`card cv-preview cv-preview-${template}`}>
        <div className="preview-meta">
          <span className="badge">Aperçu en temps réel</span>
          <p className="muted">Template {selectedTemplate.name}</p>
        </div>
        <header className="preview-header">
          <h2>{fullName || "Votre nom complet"}</h2>
          <p>{selectedTemplate.description}</p>
        </header>

        <div className="preview-section">
          <h3>Expériences</h3>
          {content.experiences.filter((item) => item.company || item.role || item.summary).map((item, index) => (
            <article key={`preview-exp-${index}`} className="preview-item">
              <div className="preview-item-header">
                <strong>{item.role || "Poste"}</strong>
                <span>{item.startDate || "Début"} - {item.endDate || "Fin"}</span>
              </div>
              <p className="preview-subtitle">{item.company || "Entreprise"}</p>
              <p>{item.summary || "Décrivez ici vos réalisations clés."}</p>
            </article>
          ))}
        </div>

        <div className="preview-section">
          <h3>Compétences</h3>
          <div className="preview-tags">
            {content.skills.filter(Boolean).map((skill, index) => (
              <span key={`preview-skill-${index}`} className="preview-tag">{skill}</span>
            ))}
            {content.skills.filter(Boolean).length === 0 ? <span className="muted">Ajoutez vos compétences clés.</span> : null}
          </div>
        </div>

        <div className="preview-section">
          <h3>Formation</h3>
          {content.education.filter((item) => item.institution || item.degree || item.summary).map((item, index) => (
            <article key={`preview-edu-${index}`} className="preview-item">
              <div className="preview-item-header">
                <strong>{item.degree || "Diplôme"}</strong>
                <span>{item.startDate || "Début"} - {item.endDate || "Fin"}</span>
              </div>
              <p className="preview-subtitle">{item.institution || "Établissement"}</p>
              <p>{item.summary || "Présentez votre parcours académique."}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}