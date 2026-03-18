import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { listUserDocuments } from "@/modules/documents";
import { DocumentList } from "@/modules/documents/ui/components/document-list";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Suivez vos documents, paiements et téléchargements depuis le dashboard CVFlash.",
};

function formatPercent(value: number) {
  return `${Math.round(value)} %`;
}

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const documents = await listUserDocuments(session.user.id);
  const cvCount = documents.filter((document) => document.type === "CV").length;
  const coverLetterCount = documents.filter((document) => document.type === "COVER_LETTER").length;
  const unlockedCount = documents.filter((document) => document.access.unlocked).length;
  const lockedCount = documents.length - unlockedCount;
  const successRate = documents.length > 0 ? (unlockedCount / documents.length) * 100 : 0;
  const latestDocuments = documents.slice(0, 5);
  const showOnboarding = documents.length === 0;

  return (
    <section className="page dashboard-page">
      <section className="hero dashboard-hero">
        <div>
          <span className="badge">Dashboard final</span>
          <h1>Bonjour {session.user.name ?? session.user.email}</h1>
          <p className="muted">
            Retrouvez tous vos CV et lettres, leur historique, leur statut de paiement et les actions rapides pour
            modifier, supprimer ou télécharger vos documents.
          </p>
        </div>
        <div className="stack-actions">
          <Link href="/cvs/new" className="primary-link">
            Nouveau CV
          </Link>
          <Link href="/letters/new" className="secondary-link">
            Nouvelle lettre
          </Link>
          <Link href="/pricing" className="secondary-link">
            Tarifs
          </Link>
        </div>
      </section>

      {showOnboarding ? (
        <section className="card onboarding-banner">
          <div>
            <span className="badge">Nouveau sur CVFlash</span>
            <h2>Suivez ce mini tutoriel pour lancer votre première candidature</h2>
            <p className="muted">
              En 3 étapes : créez un CV, générez une lettre adaptée, puis choisissez votre template et débloquez le PDF final.
            </p>
          </div>
          <div className="card-grid onboarding-grid">
            <article className="nested-card">
              <h3>1. Génération CV / lettre</h3>
              <p className="muted">Commencez par remplir votre profil, votre poste ciblé et vos expériences. CVFlash structure automatiquement le contenu.</p>
            </article>
            <article className="nested-card">
              <h3>2. Templates et options</h3>
              <p className="muted">Choisissez un rendu Moderne, Classique ou Minimal. Ajustez le contenu avant de finaliser l’export.</p>
            </article>
            <article className="nested-card">
              <h3>3. Passez à l’action</h3>
              <p className="muted">Quand votre document est prêt, débloquez le PDF par Stripe ou PayPal et téléchargez-le depuis votre historique.</p>
            </article>
          </div>
          <div className="stack-actions">
            <Link href="/cvs/new" className="primary-link">
              Commencer maintenant
            </Link>
            <Link href="/templates" className="secondary-link">
              Voir les templates
            </Link>
          </div>
        </section>
      ) : null}

      <section className="card-grid dashboard-kpi-grid">
        <article className="card dashboard-kpi-card">
          <p className="muted">Documents générés</p>
          <h2>{documents.length}</h2>
          <p className="muted">Vue centrale de tous vos contenus sauvegardés.</p>
        </article>
        <article className="card dashboard-kpi-card">
          <p className="muted">CV</p>
          <h2>{cvCount}</h2>
          <p className="muted">Modifiez et réutilisez vos CV existants.</p>
        </article>
        <article className="card dashboard-kpi-card">
          <p className="muted">Lettres</p>
          <h2>{coverLetterCount}</h2>
          <p className="muted">Centralisez vos candidatures et variantes.</p>
        </article>
        <article className="card dashboard-kpi-card">
          <p className="muted">Documents débloqués</p>
          <h2>{unlockedCount}</h2>
          <p className="muted">Taux d’accès PDF : {formatPercent(successRate)}</p>
        </article>
      </section>

      <section className="card-grid dashboard-overview-grid">
        <article className="card dashboard-panel">
          <h2>Actions rapides</h2>
          <p className="muted">Préparez votre prochain envoi en quelques clics.</p>
          <div className="stack-actions">
            <Link href="/cvs/new" className="primary-link">
              Créer un CV
            </Link>
            <Link href="/letters/new" className="secondary-link">
              Créer une lettre
            </Link>
            <Link href="/documents" className="secondary-link">
              Voir tout l’historique
            </Link>
          </div>
        </article>
        <article className="card dashboard-panel">
          <h2>État des paiements</h2>
          <div className="dashboard-payment-stats">
            <div>
              <strong>{unlockedCount}</strong>
              <p className="muted">PDF débloqués</p>
            </div>
            <div>
              <strong>{lockedCount}</strong>
              <p className="muted">Documents encore verrouillés</p>
            </div>
          </div>
          <p className="muted">
            Seuls les utilisateurs ayant payé peuvent télécharger un PDF. Les documents déjà débloqués restent accessibles
            depuis l’historique.
          </p>
        </article>
      </section>

      <section className="card dashboard-history-card">
        <div className="section-header">
          <div>
            <span className="badge">Historique complet</span>
            <h2>Derniers documents et accès</h2>
            <p className="muted">Date, template, statut, paiement et actions sont regroupés dans une seule vue.</p>
          </div>
        </div>
        {latestDocuments.length === 0 ? (
          <div className="nested-card">
            <p className="muted">Aucun document sauvegardé pour le moment.</p>
            <div className="stack-actions">
              <Link href="/cvs/new" className="primary-link">
                Créer mon premier CV
              </Link>
              <Link href="/letters/new" className="secondary-link">
                Créer une lettre
              </Link>
            </div>
          </div>
        ) : (
          <DocumentList documents={latestDocuments} enableBulkSelection={false} />
        )}
      </section>
    </section>
  );
}
