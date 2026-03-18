import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mentions légales | CVFlash",
  description: "Mentions légales de CVFlash : éditeur, hébergement, contact et responsabilités du service.",
};

export default function LegalPage() {
  return (
    <section className="page legal-page">
      <div className="card">
        <span className="badge">Informations légales</span>
        <h1>Mentions légales</h1>
        <p className="muted">Ces informations encadrent l’édition et l’hébergement du service CVFlash.</p>
      </div>

      <div className="card legal-content">
        <h2>Éditeur du service</h2>
        <p>CVFlash est un service SaaS de génération de CV et de lettres de motivation.</p>
        <p>Email de contact : <Link href="mailto:contact@cvflash.fr">contact@cvflash.fr</Link></p>

        <h2>Hébergement</h2>
        <p>L’application est conçue pour être hébergée sur Vercel avec une base PostgreSQL sécurisée.</p>

        <h2>Propriété intellectuelle</h2>
        <p>Les contenus, marques, interfaces et composants du service CVFlash sont protégés par le droit applicable.</p>

        <h2>Responsabilité</h2>
        <p>CVFlash fournit un outil d’assistance à la rédaction. L’utilisateur reste responsable des informations transmises et des candidatures envoyées.</p>
      </div>
    </section>
  );
}
