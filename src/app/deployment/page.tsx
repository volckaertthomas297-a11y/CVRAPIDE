import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Déploiement",
  description: "Checklist intégrée pour déployer CVFlash sur Vercel avec PostgreSQL, Prisma, Stripe, PayPal et emails transactionnels.",
};

const sections = [
  {
    title: "Plateforme et base de données",
    items: [
      "Configurer le projet sur Vercel avec les variables d’environnement de production.",
      "Provisionner PostgreSQL et vérifier DATABASE_URL.",
      "Exécuter npm.cmd exec prisma generate puis les migrations Prisma côté déploiement.",
    ],
  },
  {
    title: "Authentification et sécurité",
    items: [
      "Définir NEXTAUTH_SECRET et NEXTAUTH_URL / APP_BASE_URL.",
      "Vérifier l’inscription, la connexion et le flux mot de passe oublié / reset password.",
      "Contrôler les headers de sécurité et les routes same-origin critiques.",
    ],
  },
  {
    title: "Paiements et webhooks",
    items: [
      "Renseigner Stripe : STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET.",
      "Renseigner PayPal : PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID.",
      "Brancher les webhooks Stripe et PayPal vers les routes API de production et tester la finalisation de paiement.",
    ],
  },
  {
    title: "Emails transactionnels",
    items: [
      "Choisir EMAIL_PROVIDER=console pour fallback interne, ou préparer SMTP via EMAIL_SMTP_HOST / PORT / USER / PASSWORD.",
      "Vérifier l’envoi des emails d’inscription, reset password, confirmation de paiement et PDF prêt.",
      "Contrôler EMAIL_FROM et, si besoin, EMAIL_LOG_RECIPIENT_OVERRIDE en environnement de test.",
    ],
  },
  {
    title: "Vérifications fonctionnelles finales",
    items: [
      "Tester création CV, création lettre, prévisualisation, paiement, téléchargement PDF et dashboard.",
      "Vérifier les pages publiques : accueil, tarifs, templates, login, register, legal, privacy, terms.",
      "Confirmer robots, sitemap et metadata SEO en production.",
    ],
  },
];

export default function DeploymentPage() {
  return (
    <section className="page legal-page">
      <div className="card">
        <span className="badge">Checklist de production</span>
        <h1>Déploiement CVFlash</h1>
        <p className="muted">Page intégrée destinée aux admins et développeurs pour préparer le lancement du SaaS.</p>
      </div>

      <div className="card legal-content">
        {sections.map((section) => (
          <section key={section.title} className="deployment-section">
            <h2>{section.title}</h2>
            <ul className="marketing-list">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
