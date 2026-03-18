import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { auth } from "@/auth";

export default async function ProtectedAppLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return children;
}