import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Tarifs",
  description: "Découvrez les tarifs CVFlash : génération gratuite et téléchargement PDF à l’unité.",
};

const plans = [
  {
    name: "Découverte",
    price: "0 €",
    description: "Parfait pour générer gratuitement son CV et sa lettre avant de décider.",
    cta: "Créer mon CV gratuitement",
    href: "/register",
    features: [
      "Génération de CV et lettre",
      "Prévisualisation des documents",
      "Choix entre Moderne, Classique et Minimal",
      "Historique disponible dans le dashboard",
    ],
  },
  {
    name: "PDF à l’unité",
    price: "4,90 €",
    description: "Débloque un document final, téléchargeable en PDF à tout moment.",
    cta: "Commencer maintenant",
    href: "/dashboard",
    highlighted: true,
    features: [
      "Téléchargement PDF HD",
      "Paiement sécurisé Stripe ou PayPal",
      "Accès conservé dans l’historique",
      "Suppression et gestion depuis le dashboard",
    ],
  },
  {
    name: "Usage intensif",
    price: "Flexible",
    description: "Pour les utilisateurs qui créent plusieurs versions et candidatures.",
    cta: "Voir les templates",
    href: "/templates",
    features: [
      "Multiples CV et lettres",
      "Suivi des statuts de paiement",
      "Export ZIP des documents débloqués",
      "Parcours mobile-first prêt à l’emploi",
    ],
  },
];

const faq = [
  {
    question: "Puis-je tester CVFlash gratuitement ?",
    answer: "Oui. Tu peux générer tes documents, les prévisualiser et les retrouver dans ton dashboard sans payer.",
  },
  {
    question: "Quand est-ce que je paie ?",
    answer: "Le paiement intervient uniquement lorsque tu veux débloquer le téléchargement PDF d’un document.",
  },
  {
    question: "Le paiement est-il sécurisé ?",
    answer: "Oui. Le parcours existant réutilise Stripe et PayPal pour un paiement sécurisé, rapide et simple.",
  },
];

export default function PricingPage() {
  return (
    <section className="page marketing-page">
      <section className="hero marketing-hero compact-hero">
        <div className="marketing-hero-content">
          <span className="badge">Tarifs CVFlash</span>
          <h1>Une tarification simple pour convertir sans friction</h1>
          <p className="marketing-subtitle">Génère gratuitement, paie seulement quand tu veux télécharger</p>
          <p className="muted">
            Le modèle économique CVFlash est pensé pour rassurer : création libre, aperçu immédiat et paiement uniquement
            au moment où le document final est prêt à être exporté.
          </p>
          <div className="stack-actions">
            <Link href="/register" className="primary-link">
              Créer mon CV gratuitement
            </Link>
            <Link href="/templates" className="secondary-link">
              Voir les modèles
            </Link>
          </div>
        </div>
      </section>

      <section className="card marketing-section">
        <div className="section-header">
          <div>
            <span className="badge">Offres</span>
            <h2>Des options réalistes pour un SaaS monétisable</h2>
          </div>
        </div>
        <div className="card-grid pricing-grid">
          {plans.map((plan) => (
            <article key={plan.name} className={`card pricing-card${plan.highlighted ? " pricing-card-highlighted" : ""}`}>
              <p className="pricing-card-title">{plan.name}</p>
              <h3>{plan.price}</h3>
              <p className="muted">{plan.description}</p>
              <ul className="marketing-list">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <Link href={plan.href} className={plan.highlighted ? "primary-link" : "secondary-link"}>
                {plan.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="card marketing-section reassurance-section">
        <div className="section-header">
          <div>
            <span className="badge">FAQ</span>
            <h2>Les réponses qui rassurent avant le paiement</h2>
          </div>
        </div>
        <div className="card-grid reassurance-grid">
          {faq.map((item) => (
            <article key={item.question} className="nested-card reassurance-card">
              <h3>{item.question}</h3>
              <p className="muted">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
