import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { CoverLetterBuilder } from "@/modules/documents/ui/builders/cover-letter-builder";
import type { CoverLetterContent } from "@/types/documents";

function createInitialContent(name: string | null, email: string | null): CoverLetterContent {
  return {
    fullName: name ?? "",
    email: email ?? "",
    company: "",
    targetRole: "",
    personalInfo: "",
    generatedLetter: "",
  };
}

export default async function NewLetterPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <section className="page">
      <CoverLetterBuilder initialContent={createInitialContent(session.user.name, session.user.email)} />
    </section>
  );
}
