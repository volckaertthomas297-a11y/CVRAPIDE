import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CGU | CVFlash",
  description: "Conditions générales d’utilisation du service CVFlash.",
};

export default function TermsPage() {
  return (
    <section className="page legal-page">
      <div className="card">
        <span className="badge">Cadre contractuel</span>
        <h1>Conditions générales d’utilisation</h1>
        <p className="muted">Les présentes conditions encadrent l’utilisation du service CVFlash.</p>
      </div>

      <div className="card legal-content">
        <h2>Objet</h2>
        <p>CVFlash permet de générer, modifier et exporter des CV et lettres de motivation depuis une interface en ligne.</p>

        <h2>Accès au service</h2>
        <p>L’accès à certaines fonctionnalités nécessite la création d’un compte utilisateur. L’utilisateur s’engage à fournir des informations exactes et à préserver la confidentialité de ses accès.</p>

        <h2>Paiement</h2>
        <p>Le téléchargement PDF peut nécessiter un paiement unitaire traité via Stripe ou PayPal selon le parcours choisi.</p>

        <h2>Engagements utilisateur</h2>
        <p>L’utilisateur s’interdit tout usage illicite, frauduleux ou portant atteinte au bon fonctionnement du service.</p>

        <h2>Disponibilité</h2>
        <p>CVFlash met en œuvre les moyens raisonnables pour assurer la disponibilité de la plateforme sans garantie d’absence totale d’interruption.</p>
      </div>
    </section>
  );
}
