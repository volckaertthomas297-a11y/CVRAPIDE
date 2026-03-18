import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Accueil",
  description: "CVFlash vous aide à créer un CV, une lettre et à débloquer votre PDF en quelques minutes.",
};

const metrics = [
  { value: "+10 000", label: "CV générés" },
  { value: "60 secondes", label: "pour obtenir un premier résultat" },
  { value: "3 modèles", label: "professionnels prêts à personnaliser" },
];

const steps = [
  {
    title: "1. Renseigne ton profil",
    description: "Ajoute tes informations, même sans expérience, puis laisse CVFlash structurer ton profil.",
  },
  {
    title: "2. Génère ton CV et ta lettre",
    description: "Choisis un modèle Moderne, Classique ou Minimal et obtiens un rendu professionnel automatiquement.",
  },
  {
    title: "3. Débloque et télécharge",
    description: "Inscris-toi, valide ton paiement si besoin, puis télécharge ton PDF prêt à envoyer.",
  },
];

const templates = [
  {
    name: "Moderne",
    accent: "Accent bleu, mise en avant des compétences, idéal pour les profils dynamiques.",
  },
  {
    name: "Classique",
    accent: "Présentation sobre et rassurante, parfaite pour les candidatures polyvalentes.",
  },
  {
    name: "Minimal",
    accent: "Design épuré centré sur le contenu, pensé pour aller à l’essentiel.",
  },
];

const pricing = [
  {
    title: "Gratuit",
    price: "0 €",
    description: "Pour tester CVFlash et générer ton contenu.",
    features: [
      "Création de CV et lettres",
      "Choix du modèle",
      "Historique dans le dashboard",
      "Prévisualisation avant paiement",
    ],
  },
  {
    title: "Téléchargement PDF",
    price: "4,90 €",
    description: "Paiement par document pour débloquer l’export final.",
    features: [
      "Téléchargement PDF HD",
      "Paiement sécurisé Stripe / PayPal",
      "Accès au document débloqué depuis le dashboard",
      "Suppression et gestion complète de l’historique",
    ],
    highlighted: true,
  },
];

const reassurances = [
  "Paiement sécurisé et rapide",
  "Parcours simple de l’inscription au téléchargement",
  "Compatible mobile, tablette et desktop",
];

export default function HomePage() {
  return (
    <section className="page marketing-page">
      <section className="hero marketing-hero">
        <div className="marketing-hero-content">
          <span className="badge">SaaS CVFlash</span>
          <h1>Crée un CV professionnel qui te fait embaucher en 2 minutes</h1>
          <p className="marketing-subtitle">CV + lettre générés automatiquement, sans expérience</p>
          <p className="muted">
            Un parcours simple pour passer de l’idée à un document prêt à envoyer : inscription, génération,
            paiement et téléchargement depuis un dashboard centralisé.
          </p>
          <div className="stack-actions">
            <Link href="/register" className="primary-link">
              Créer mon CV gratuitement
            </Link>
            <Link href="/pricing" className="secondary-link">
              Voir les tarifs
            </Link>
          </div>
          <div className="marketing-metrics" aria-label="Preuves sociales CVFlash">
            {metrics.map((metric) => (
              <article key={metric.label} className="marketing-stat">
                <strong>{metric.value}</strong>
                <span className="muted">{metric.label}</span>
              </article>
            ))}
          </div>
        </div>
        <div className="marketing-preview card">
          <div className="preview-shell">
            <div className="preview-shell-header">
              <span className="badge">Résultat en 60 secondes</span>
              <span className="muted">CV + lettre + paiement</span>
            </div>
            <div className="preview-shell-body">
              <div className="preview-column">
                <h2>Parcours prêt à convertir</h2>
                <ul className="marketing-list">
                  <li>Inscription rapide</li>
                  <li>Génération automatique</li>
                  <li>Paiement sécurisé</li>
                  <li>Téléchargement PDF immédiat</li>
                </ul>
              </div>
              <div className="preview-column preview-highlight">
                <p className="muted">Modèle actif</p>
                <strong>Moderne</strong>
                <p className="muted">Accès PDF : débloqué après paiement</p>
                <Link href="/templates" className="text-button">
                  Voir les modèles
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="card marketing-section">
        <div className="section-header">
          <div>
            <span className="badge">Comment ça marche</span>
            <h2>Un tunnel simple pour candidater plus vite</h2>
          </div>
          <Link href="/dashboard" className="text-button">
            Accéder au dashboard
          </Link>
        </div>
        <div className="card-grid marketing-steps-grid">
          {steps.map((step) => (
            <article key={step.title} className="nested-card marketing-step-card">
              <h3>{step.title}</h3>
              <p className="muted">{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="card marketing-section">
        <div className="section-header">
          <div>
            <span className="badge">Modèles</span>
            <h2>Des aperçus pensés pour convertir</h2>
          </div>
          <Link href="/templates" className="text-button">
            Explorer les templates
          </Link>
        </div>
        <div className="card-grid template-showcase-grid">
          {templates.map((template) => (
            <article key={template.name} className="nested-card template-showcase-card">
              <div className="template-miniature" aria-hidden="true">
                <div className="template-miniature-header" />
                <div className="template-miniature-line short" />
                <div className="template-miniature-line" />
                <div className="template-miniature-grid">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
              <h3>{template.name}</h3>
              <p className="muted">{template.accent}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="card marketing-section pricing-highlight-section">
        <div className="section-header">
          <div>
            <span className="badge">Prix</span>
            <h2>Commence gratuitement, paie seulement au téléchargement</h2>
          </div>
          <Link href="/pricing" className="text-button">
            Détail des offres
          </Link>
        </div>
        <div className="card-grid pricing-grid">
          {pricing.map((plan) => (
            <article key={plan.title} className={`card pricing-card${plan.highlighted ? " pricing-card-highlighted" : ""}`}>
              <p className="pricing-card-title">{plan.title}</p>
              <h3>{plan.price}</h3>
              <p className="muted">{plan.description}</p>
              <ul className="marketing-list">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="card marketing-section reassurance-section">
        <div className="section-header">
          <div>
            <span className="badge">Rassurance</span>
            <h2>Paiement sécurisé, rapide et simple</h2>
          </div>
        </div>
        <div className="card-grid reassurance-grid">
          {reassurances.map((item) => (
            <article key={item} className="nested-card reassurance-card">
              <strong>{item}</strong>
              <p className="muted">Tout est conçu pour limiter les frictions jusqu’au téléchargement du PDF final.</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="card marketing-footer">
        <div>
          <h2>CVFlash</h2>
          <p className="muted">Le SaaS de génération de CV et lettres orienté conversion.</p>
        </div>
        <div className="footer-links">
          <Link href="mailto:contact@cvflash.fr" className="text-button">
            contact
          </Link>
          <Link href="/legal" className="text-button">
            mentions légales
          </Link>
          <Link href="/privacy" className="text-button">
            confidentialité
          </Link>
          <Link href="/terms" className="text-button">
            CGU
          </Link>
        </div>
      </footer>
    </section>
  );
}
