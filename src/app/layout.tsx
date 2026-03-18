import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

import { AuthSessionProvider } from "@/modules/auth";
import { appConfig } from "@/modules/shared/core/config/app.config";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.url),
  title: {
    default: appConfig.name,
    template: `%s | ${appConfig.name}`,
  },
  description: appConfig.description,
  openGraph: {
    title: appConfig.name,
    description: appConfig.description,
    url: appConfig.url,
    siteName: appConfig.name,
    locale: appConfig.locale,
    type: "website",
    images: [
      {
        url: appConfig.ogImage,
        width: 1200,
        height: 630,
        alt: `${appConfig.name} - génération de CV et lettres`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: appConfig.name,
    description: appConfig.description,
    images: [appConfig.ogImage],
  },
  alternates: {
    canonical: appConfig.url,
  },
};

const navigation = [
  { href: "/", label: "Accueil" },
  { href: "/pricing", label: "Tarifs" },
  { href: "/templates", label: "Templates" },
  { href: "/legal", label: "Mentions légales" },
  { href: "/privacy", label: "Confidentialité" },
  { href: "/terms", label: "CGU" },
  { href: "/login", label: "Connexion" },
  { href: "/register", label: "Inscription" },
  { href: "/dashboard", label: "Dashboard" },
];

const footerLinks = [
  { href: "/legal", label: "Mentions légales" },
  { href: "/privacy", label: "Politique de confidentialité" },
  { href: "/terms", label: "CGU" },
  { href: "/deployment", label: "Déploiement" },
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <AuthSessionProvider>
          <div className="shell">
            <header className="header">
              <Link href="/" className="brand">
                {appConfig.name}
              </Link>
              <nav className="nav">
                {navigation.map((item) => (
                  <Link key={item.href} href={item.href}>
                    {item.label}
                  </Link>
                ))}
              </nav>
            </header>
            <main className="main">{children}</main>
            <footer className="site-footer">
              <div>
                <strong>{appConfig.name}</strong>
                <p className="muted">Générez, débloquez et téléchargez vos CV et lettres en ligne.</p>
              </div>
              <nav className="footer-links">
                {footerLinks.map((item) => (
                  <Link key={item.href} href={item.href} className="text-button">
                    {item.label}
                  </Link>
                ))}
              </nav>
            </footer>
          </div>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
