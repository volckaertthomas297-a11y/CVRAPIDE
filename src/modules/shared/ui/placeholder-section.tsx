import type { ReactNode } from "react";

export function PlaceholderSection({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="placeholder-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
