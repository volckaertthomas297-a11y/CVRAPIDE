import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Templates",
  description: "Explorez les templates CVFlash : Moderne, Classique et Minimal pour vos candidatures.",
};

const templates = [
  {
    name: "Moderne",
    tone: "Impact visuel fort",
    description: "Hiérarchie claire, accent premium et mise en avant rapide des compétences clés.",
    idealFor: "Jeunes profils, reconversion, métiers du digital",
  },
  {
    name: "Classique",
    tone: "Professionnel et rassurant",
    description: "Structure équilibrée, lisibilité maximale et rendu sobre pour toutes les candidatures.",
    idealFor: "Fonctions support, administration, commerce",
  },
  {
    name: "Minimal",
    tone: "Épuré et direct",
    description: "Design sobre centré sur le contenu, parfait pour aller à l’essentiel sans surcharge visuelle.",
    idealFor: "Étudiants, stages, candidatures spontanées",
  },
];

export default function TemplatesPage() {
  return (
    <section className="page marketing-page">
      <section className="hero marketing-hero compact-hero">
        <div className="marketing-hero-content">
          <span className="badge">Templates CVFlash</span>
          <h1>Choisis le modèle qui valorise ton profil</h1>
          <p className="marketing-subtitle">Aperçus Moderne, Classique et Minimal prêts pour la génération</p>
          <p className="muted">
            Chaque template a été pensé pour rester simple à remplir, lisible sur mobile et convaincant au moment du
            téléchargement PDF.
          </p>
          <div className="stack-actions">
            <Link href="/register" className="primary-link">
              Créer mon CV gratuitement
            </Link>
            <Link href="/pricing" className="secondary-link">
              Voir les tarifs
            </Link>
          </div>
        </div>
      </section>

      <section className="card marketing-section">
        <div className="section-header">
          <div>
            <span className="badge">Catalogue</span>
            <h2>Des modèles plus présentables et orientés conversion</h2>
          </div>
        </div>
        <div className="card-grid template-showcase-grid">
          {templates.map((template) => (
            <article key={template.name} className="card template-detail-card">
              <div className="template-mockup" aria-hidden="true">
                <div className="template-mockup-sidebar" />
                <div className="template-mockup-content">
                  <div className="template-miniature-header" />
                  <div className="template-miniature-line short" />
                  <div className="template-miniature-line" />
                  <div className="template-miniature-grid">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
              <div className="template-detail-copy">
                <span className="badge">{template.tone}</span>
                <h3>{template.name}</h3>
                <p className="muted">{template.description}</p>
                <p><strong>Idéal pour :</strong> {template.idealFor}</p>
                <Link href="/register" className="secondary-link">
                  Utiliser ce modèle
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
