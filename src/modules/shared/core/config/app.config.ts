export const appConfig = {
  name: "CVFlash",
  description: "Créez un CV et une lettre de motivation professionnels, débloquez le PDF et suivez vos documents depuis un dashboard centralisé.",
  locale: "fr-FR",
  url: process.env.APP_BASE_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000",
  ogImage: "/og-default.png",
  company: {
    legalName: "CVFlash",
    email: "contact@cvflash.fr",
  },
};
