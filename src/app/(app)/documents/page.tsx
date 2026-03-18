import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { listUserDocuments } from "@/modules/documents";
import { DocumentList } from "@/modules/documents/ui/components/document-list";

export default async function DocumentsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const documents = await listUserDocuments(session.user.id);

  return (
    <section className="page">
      <div className="page-header-inline">
        <div>
          <h1>Documents</h1>
          <p className="muted">Retrouvez vos CV sauvegardés, vos lettres de motivation et vos accès de réédition.</p>
        </div>
        <div className="stack-actions">
          <Link href="/cvs/new" className="secondary-link">
            Nouveau CV
          </Link>
          <Link href="/letters/new" className="primary-link">
            Créer une lettre
          </Link>
        </div>
      </div>
      <DocumentList documents={documents} enableBulkSelection />
    </section>
  );
}
