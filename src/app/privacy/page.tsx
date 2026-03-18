import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Politique de confidentialité | CVFlash",
  description: "Politique de confidentialité de CVFlash : données collectées, finalités et droits des utilisateurs.",
};

export default function PrivacyPage() {
  return (
    <section className="page legal-page">
      <div className="card">
        <span className="badge">Données personnelles</span>
        <h1>Politique de confidentialité</h1>
        <p className="muted">Cette page décrit le traitement des données personnelles au sein de CVFlash.</p>
      </div>

      <div className="card legal-content">
        <h2>Données traitées</h2>
        <p>CVFlash traite les données de compte, les contenus saisis pour les CV et lettres, ainsi que les informations techniques nécessaires à la sécurité et au paiement.</p>

        <h2>Finalités</h2>
        <p>Les données sont utilisées pour permettre l’authentification, la sauvegarde des documents, la génération des exports PDF, le suivi des paiements et l’envoi d’emails transactionnels.</p>

        <h2>Durée de conservation</h2>
        <p>Les données sont conservées pendant la durée nécessaire au fonctionnement du compte et au respect des obligations légales et contractuelles.</p>

        <h2>Droits des utilisateurs</h2>
        <p>Chaque utilisateur peut demander l’accès, la rectification ou la suppression de ses données en contactant l’éditeur du service.</p>

        <h2>Sous-traitants</h2>
        <p>Selon la configuration de production, CVFlash peut s’appuyer sur Vercel, PostgreSQL, Stripe, PayPal et un futur provider email SMTP/API.</p>
      </div>
    </section>
  );
}
