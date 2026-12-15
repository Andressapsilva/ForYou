export const SITE_TITLE = "ForYou — Cartas digitais feitas com carinho";
export const SITE_DESCRIPTION =
  "Transforme seus sentimentos em cartas especiais. Crie, personalize e compartilhe momentos através de palavras.";

const configuredUrl = import.meta.env["VITE_SITE_URL"];

export const SITE_URL = configuredUrl ? new URL("/", configuredUrl).href : undefined;
export const SOCIAL_IMAGE = SITE_URL
  ? new URL("/branding/social-card.png", SITE_URL).href
  : "/branding/social-card.png";
