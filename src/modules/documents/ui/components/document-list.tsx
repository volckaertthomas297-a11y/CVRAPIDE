"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import type { BulkPdfExportPayload, CoverLetterContent, CvContent, DocumentSummary } from "@/types/documents";

function isCvContent(content: DocumentSummary["content"]): content is CvContent {
  return !!content && "experiences" in content && "skills" in content && "education" in content;
}

function isCoverLetterContent(content: DocumentSummary["content"]): content is CoverLetterContent {
  return !!content && "generatedLetter" in content && "company" in content;
}

function buildEditHref(document: DocumentSummary) {
  return document.type === "CV" ? "/cvs/new" : `/letters/${document.id}`;
}

function formatDocumentType(type: DocumentSummary["type"]) {
  return type === "CV" ? "CV" : "Lettre de motivation";
}

function formatDocumentStatus(status: DocumentSummary["status"]) {
  switch (status) {
    case "DRAFT":
      return "Brouillon";
    case "GENERATED":
      return "Généré";
    case "ARCHIVED":
      return "Archivé";
    default:
      return status;
  }
}

function formatAccessStatus(document: DocumentSummary) {
  if (document.access.unlocked) {
    return "Téléchargement autorisé";
  }

  if (document.access.status === "requires_action") {
    return "Paiement en attente";
  }

  if (document.access.status === "failed") {
    return "Paiement échoué";
  }

  return "Paiement requis";
}

async function readErrorMessage(response: Response, fallback: string) {
  try {
    const payload = (await response.json()) as { error?: { message?: string } };
    return payload.error?.message ?? fallback;
  } catch {
    return response.statusText || fallback;
  }
}

async function downloadFile(url: string, fallbackFilename: string, init?: RequestInit) {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, "Téléchargement impossible."));
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  const disposition = response.headers.get("content-disposition") ?? "";
  const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);
  anchor.href = objectUrl;
  anchor.download = filenameMatch?.[1] ?? fallbackFilename;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function DocumentList({ documents, enableBulkSelection = true }: { documents: DocumentSummary[]; enableBulkSelection?: boolean }) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloadState, setDownloadState] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  const [paymentState, setPaymentState] = useState<Record<string, "idle" | "loading" | "error" | "success">>({});
  const [deletingIds, setDeletingIds] = useState<string[]>([]);
  const [localDocuments, setLocalDocuments] = useState(documents);

  const selectableIds = useMemo(
    () => localDocuments.filter((document) => document.access.unlocked).map((document) => document.id),
    [localDocuments],
  );
  const allSelected = selectableIds.length > 0 && selectedIds.length === selectableIds.length;

  function toggleSelection(documentId: string) {
    setSelectedIds((current) =>
      current.includes(documentId) ? current.filter((id) => id !== documentId) : [...current, documentId],
    );
  }

  function toggleSelectAll() {
    setSelectedIds((current) => (current.length === selectableIds.length ? [] : selectableIds));
  }

  async function handleSingleDownload(document: DocumentSummary) {
    setDownloadState("loading");
    setMessage("");

    try {
      await downloadFile(`/api/documents/${document.id}/pdf`, `${document.title}.pdf`);
      setDownloadState("success");
      setMessage(`Téléchargement lancé pour ${document.title}.`);
    } catch (error) {
      setDownloadState("error");
      setMessage(error instanceof Error ? error.message : "Téléchargement impossible.");
    }
  }

  async function handleBulkDownload() {
    if (selectedIds.length === 0) {
      setDownloadState("error");
      setMessage("Sélectionnez au moins un document payé.");
      return;
    }

    setDownloadState("loading");
    setMessage("");

    try {
      const payload: BulkPdfExportPayload = { ids: selectedIds };
      await downloadFile("/api/documents/pdf/bulk", "cvflash-export.zip", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      setDownloadState("success");
      setMessage(`Archive générée pour ${selectedIds.length} document(s).`);
    } catch (error) {
      setDownloadState("error");
      setMessage(error instanceof Error ? error.message : "Export ZIP impossible.");
    }
  }

  async function handleCheckout(document: DocumentSummary, provider: "stripe" | "paypal") {
    setPaymentState((current) => ({ ...current, [document.id]: "loading" }));
    setMessage("");

    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          provider,
        }),
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Paiement impossible."));
      }

      const payload = (await response.json()) as {
        data?: {
          unlocked?: boolean;
          paypal?: { approveUrl?: string | null };
          stripe?: { clientSecret?: string | null };
        };
      };

      if (payload.data?.unlocked) {
        setPaymentState((current) => ({ ...current, [document.id]: "success" }));
        setMessage(`Le document ${document.title} est déjà débloqué.`);
        router.refresh();
        return;
      }

      if (provider === "paypal" && payload.data?.paypal?.approveUrl) {
        window.location.href = payload.data.paypal.approveUrl;
        return;
      }

      if (provider === "stripe") {
        if (payload.data?.stripe?.clientSecret) {
          setMessage("Intention Stripe créée. Finalisez le paiement côté Stripe Elements/Checkout client si configuré.");
          setPaymentState((current) => ({ ...current, [document.id]: "success" }));
          router.refresh();
          return;
        }

        throw new Error("Stripe n'est pas configuré sur cet environnement.");
      }

      throw new Error("PayPal n'est pas configuré sur cet environnement.");
    } catch (error) {
      setPaymentState((current) => ({ ...current, [document.id]: "error" }));
      setMessage(error instanceof Error ? error.message : "Paiement impossible.");
    }
  }

  async function handleDelete(document: DocumentSummary) {
    const confirmed = window.confirm(`Supprimer définitivement \"${document.title}\" ? Cette action est irréversible.`);

    if (!confirmed) {
      return;
    }

    setDeletingIds((current) => [...current, document.id]);
    setMessage("");

    try {
      const response = await fetch(`/api/documents/${document.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response, "Suppression impossible."));
      }

      setLocalDocuments((current) => current.filter((item) => item.id !== document.id));
      setSelectedIds((current) => current.filter((id) => id !== document.id));
      setMessage(`Le document ${document.title} a été supprimé.`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Suppression impossible.");
    } finally {
      setDeletingIds((current) => current.filter((id) => id !== document.id));
    }
  }

  function renderAccessBadge(document: DocumentSummary) {
    if (document.access.unlocked) {
      return <span className="badge">Payé</span>;
    }

    if (document.access.status === "requires_action") {
      return <span className="badge">Paiement en attente</span>;
    }

    return <span className="badge">Verrouillé</span>;
  }

  return (
    <div className="placeholder-list">
      {localDocuments.length === 0 ? (
        <article className="card">
          <h2>Aucun document</h2>
          <p className="muted">Vous n&apos;avez encore créé aucun CV ou lettre de motivation.</p>
          <div className="stack-actions">
            <Link href="/cvs/new" className="primary-link">
              Créer mon premier CV
            </Link>
            <Link href="/letters/new" className="secondary-link">
              Créer une lettre
            </Link>
          </div>
        </article>
      ) : (
        <>
          {enableBulkSelection ? (
            <article className="card bulk-toolbar">
              <div>
                <h2>Téléchargements PDF</h2>
                <p className="muted">
                  Seuls les documents payés peuvent être exportés en PDF ou regroupés dans une archive ZIP.
                </p>
              </div>
              <div className="bulk-toolbar-actions">
                <label className="checkbox-inline">
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                  <span>Tout sélectionner</span>
                </label>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleBulkDownload}
                  disabled={downloadState === "loading" || selectedIds.length === 0}
                >
                  {downloadState === "loading" ? "Préparation..." : "Télécharger la sélection (.zip)"}
                </button>
              </div>
              <p className="muted">{selectedIds.length} document(s) payé(s) sélectionné(s)</p>
              {message ? <p className={downloadState === "error" ? "field-error" : "success-message"}>{message}</p> : null}
            </article>
          ) : null}
          {localDocuments.map((document) => {
            const isDeleting = deletingIds.includes(document.id);
            const isPaymentLoading = paymentState[document.id] === "loading";

            return (
              <article key={document.id} className="card document-card">
                <div className="document-card-header">
                  <div className="document-card-main">
                    {enableBulkSelection ? (
                      <label className="checkbox-inline document-checkbox">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(document.id)}
                          onChange={() => toggleSelection(document.id)}
                          aria-label={`Sélectionner ${document.title}`}
                          disabled={!document.access.unlocked}
                        />
                        <span className="sr-only">Sélectionner</span>
                      </label>
                    ) : null}
                    <div className="document-card-copy">
                      {renderAccessBadge(document)}
                      <h2>{document.title}</h2>
                      <div className="document-meta-grid">
                        <p className="muted"><strong>Type :</strong> {formatDocumentType(document.type)}</p>
                        <p className="muted"><strong>Statut :</strong> {formatDocumentStatus(document.status)}</p>
                        <p className="muted"><strong>Date :</strong> {new Date(document.updatedAt).toLocaleString("fr-FR")}</p>
                        <p className="muted"><strong>Template :</strong> {document.template?.name ?? "Non défini"}</p>
                        <p className="muted"><strong>Accès :</strong> {formatAccessStatus(document)}</p>
                        <p className="muted"><strong>Paiement :</strong> {document.access.provider ? document.access.provider.toUpperCase() : "À débloquer"}</p>
                      </div>
                      {!document.access.unlocked ? <p className="muted">Déblocage PDF : 4,90 € par document</p> : null}
                    </div>
                  </div>
                  <div className="document-actions responsive-actions">
                    <Link href={buildEditHref(document)} className="primary-link compact-button">
                      Modifier
                    </Link>
                    {document.access.unlocked ? (
                      <button
                        type="button"
                        className="secondary-button compact-button"
                        onClick={() => handleSingleDownload(document)}
                        disabled={downloadState === "loading"}
                      >
                        Télécharger PDF
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="secondary-button compact-button"
                          onClick={() => handleCheckout(document, "stripe")}
                          disabled={isPaymentLoading}
                        >
                          {isPaymentLoading ? "Chargement..." : "Payer par carte"}
                        </button>
                        <button
                          type="button"
                          className="secondary-button compact-button"
                          onClick={() => handleCheckout(document, "paypal")}
                          disabled={isPaymentLoading}
                        >
                          PayPal
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="danger-button compact-button"
                      onClick={() => handleDelete(document)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Suppression..." : "Supprimer"}
                    </button>
                  </div>
                </div>
                {isCvContent(document.content) ? (
                  <div className="document-summary-grid">
                    <p><strong>Nom :</strong> {[document.content.firstName, document.content.lastName].filter(Boolean).join(" ") || "Non renseigné"}</p>
                    <p><strong>Expériences :</strong> {document.content.experiences.length}</p>
                    <p><strong>Compétences :</strong> {document.content.skills.filter(Boolean).length}</p>
                    <p><strong>Formations :</strong> {document.content.education.length}</p>
                  </div>
                ) : null}
                {isCoverLetterContent(document.content) ? (
                  <div className="document-summary-grid">
                    <p><strong>Candidat :</strong> {document.content.fullName || "Non renseigné"}</p>
                    <p><strong>Entreprise :</strong> {document.content.company || "Non renseignée"}</p>
                    <p><strong>Poste :</strong> {document.content.targetRole || "Non renseigné"}</p>
                    <p>
                      <strong>Aperçu :</strong> {document.content.generatedLetter.slice(0, 80)}
                      {document.content.generatedLetter.length > 80 ? "…" : ""}
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </>
      )}
    </div>
  );
}
