"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import type { CoverLetterContent } from "@/types/documents";

type SaveState = "idle" | "saving" | "saved" | "error";
type SuggestionState = "idle" | "loading" | "error";

type BuilderErrors = {
  title?: string;
  fullName?: string;
  email?: string;
  company?: string;
  targetRole?: string;
  generatedLetter?: string;
};

function sanitizeClientContent(content: CoverLetterContent): CoverLetterContent {
  return {
    fullName: content.fullName.trim(),
    email: content.email.trim(),
    company: content.company.trim(),
    targetRole: content.targetRole.trim(),
    personalInfo: content.personalInfo.trim(),
    generatedLetter: content.generatedLetter.trim(),
  };
}

function buildDefaultTitle(content: CoverLetterContent) {
  if (content.targetRole && content.company) {
    return `Lettre ${content.targetRole} - ${content.company}`;
  }

  return "Ma lettre de motivation";
}

function validateBuilder(title: string, content: CoverLetterContent): BuilderErrors {
  const sanitized = sanitizeClientContent(content);
  const errors: BuilderErrors = {};

  if (title.trim().length < 3) {
    errors.title = "Le titre doit contenir au moins 3 caractères.";
  }

  if (sanitized.fullName.length < 2) {
    errors.fullName = "Le nom complet est requis.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitized.email)) {
    errors.email = "L'email est invalide.";
  }

  if (sanitized.company.length < 2) {
    errors.company = "L'entreprise est requise.";
  }

  if (sanitized.targetRole.length < 2) {
    errors.targetRole = "Le poste souhaité est requis.";
  }

  if (sanitized.generatedLetter.length < 40) {
    errors.generatedLetter = "Générez ou rédigez une lettre plus complète avant sauvegarde.";
  }

  return errors;
}

function Field({ label, value, onChange, placeholder, error, type = "text" }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  error?: string;
  type?: "text" | "email";
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} maxLength={type === "email" ? 160 : 120} />
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}

export function CoverLetterBuilder({
  initialDocumentId,
  initialTitle,
  initialContent,
}: {
  initialDocumentId?: string;
  initialTitle?: string;
  initialContent: CoverLetterContent;
}) {
  const router = useRouter();
  const [documentId, setDocumentId] = useState(initialDocumentId ?? "");
  const [content, setContent] = useState<CoverLetterContent>(initialContent);
  const [title, setTitle] = useState(initialTitle ?? buildDefaultTitle(initialContent));
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [suggestionState, setSuggestionState] = useState<SuggestionState>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [errors, setErrors] = useState<BuilderErrors>({});

  const previewParagraphs = useMemo(
    () => content.generatedLetter.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean),
    [content.generatedLetter],
  );

  async function handleSuggestion() {
    setSuggestionState("loading");
    setServerMessage("");

    try {
      const response = await fetch("/api/documents/letters/suggestions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: content.fullName,
          email: content.email,
          company: content.company,
          targetRole: content.targetRole,
          personalInfo: content.personalInfo,
        }),
      });

      const payload = (await response.json()) as {
        data?: {
          suggestion?: {
            title: string;
            content: CoverLetterContent;
          };
        };
        error?: { message?: string };
      };

      if (!response.ok || !payload.data?.suggestion) {
        throw new Error(payload.error?.message ?? "Impossible de générer la lettre.");
      }

      setTitle(payload.data.suggestion.title);
      setContent(payload.data.suggestion.content);
      setErrors({});
      setSuggestionState("idle");
      setServerMessage("Lettre générée avec succès.");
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
      setServerMessage("Veuillez corriger les champs avant de sauvegarder.");
      return;
    }

    setSaveState("saving");
    setServerMessage("");

    try {
      const response = await fetch("/api/documents/letters", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: documentId || undefined,
          title,
          content: sanitizeClientContent(content),
        }),
      });

      const payload = (await response.json()) as {
        data?: { document?: { id: string } };
        error?: { message?: string };
      };

      if (!response.ok || !payload.data?.document?.id) {
        throw new Error(payload.error?.message ?? "Impossible de sauvegarder la lettre.");
      }

      setDocumentId(payload.data.document.id);
      setSaveState("saved");
      setServerMessage("Lettre sauvegardée dans votre dashboard.");
      router.push(`/letters/${payload.data.document.id}`);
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
            <span className="badge">Générateur de lettres</span>
            <h1>{documentId ? "Modifier une lettre" : "Créer une lettre de motivation"}</h1>
            <p className="muted">Renseignez le poste, l'entreprise et vos informations. L'aperçu se met à jour en temps réel avant sauvegarde.</p>
          </div>
          <div className="builder-actions">
            <button type="button" className="secondary-button" onClick={handleSuggestion} disabled={suggestionState === "loading"}>
              {suggestionState === "loading" ? "Génération..." : "Générer avec l'IA simulée"}
            </button>
            <button type="button" className="primary-button" onClick={handleSave} disabled={saveState === "saving"}>
              {saveState === "saving" ? "Sauvegarde..." : documentId ? "Mettre à jour" : "Sauvegarder la lettre"}
            </button>
          </div>
        </div>

        <div className="form-grid">
          <Field label="Titre du document" value={title} onChange={setTitle} placeholder="Ex. Lettre Product Manager - CVFlash" error={errors.title} />
          <Field label="Nom complet" value={content.fullName} onChange={(value) => setContent((current) => ({ ...current, fullName: value }))} placeholder="Ex. Marie Dupont" error={errors.fullName} />
          <Field label="Email" type="email" value={content.email} onChange={(value) => setContent((current) => ({ ...current, email: value }))} placeholder="marie@example.com" error={errors.email} />
          <Field label="Entreprise" value={content.company} onChange={(value) => setContent((current) => ({ ...current, company: value }))} placeholder="Ex. CVFlash" error={errors.company} />
          <Field label="Poste souhaité" value={content.targetRole} onChange={(value) => setContent((current) => ({ ...current, targetRole: value }))} placeholder="Ex. Product Manager" error={errors.targetRole} />
        </div>

        <label className="form-field">
          <span>Informations personnelles</span>
          <textarea
            value={content.personalInfo}
            onChange={(event) => setContent((current) => ({ ...current, personalInfo: event.target.value }))}
            placeholder="Résumez vos points forts, années d'expérience, secteur, réalisations..."
            rows={4}
            maxLength={1000}
          />
        </label>

        <label className="form-field">
          <span>Lettre générée</span>
          <textarea
            value={content.generatedLetter}
            onChange={(event) => setContent((current) => ({ ...current, generatedLetter: event.target.value }))}
            placeholder="Cliquez sur “Générer avec l'IA simulée” ou rédigez votre lettre ici."
            rows={14}
            maxLength={4000}
          />
          {errors.generatedLetter ? <small className="field-error">{errors.generatedLetter}</small> : null}
        </label>

        {serverMessage ? <p className={saveState === "error" || suggestionState === "error" ? "field-error" : "success-message"}>{serverMessage}</p> : null}
      </section>

      <section className="card letter-preview">
        <div className="preview-meta">
          <span className="badge">Aperçu en temps réel</span>
          <p className="muted">Version prête à relire avant téléchargement ou enregistrement</p>
        </div>
        <header className="preview-header">
          <h2>{content.fullName || "Votre nom complet"}</h2>
          <p>{content.email || "email@example.com"}</p>
          <p>{content.targetRole || "Poste souhaité"} — {content.company || "Entreprise"}</p>
        </header>

        <div className="preview-section letter-preview-body">
          {previewParagraphs.length === 0 ? (
            <p className="muted">La lettre apparaîtra ici dès que vous commencerez à écrire ou à générer du contenu.</p>
          ) : (
            previewParagraphs.map((paragraph, index) => (
              <p key={`paragraph-${index}`}>{paragraph}</p>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
