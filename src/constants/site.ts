/**
 * The public production origin. Used whenever NEXT_PUBLIC_SITE_URL is
 * missing or points at a local address in a production build, so canonical
 * URLs, hreflang, the sitemap, robots.txt and Open Graph tags can never leak
 * `http://localhost:3000` onto the live site. If a custom domain is attached
 * later, set NEXT_PUBLIC_SITE_URL to it (Vercel's
 * VERCEL_PROJECT_PRODUCTION_URL also picks it up automatically).
 */
const PRODUCTION_ORIGIN = "https://dr-ahmed-gamal.vercel.app";

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])(:\d+)?$/i;

function normalizeOrigin(value: string | undefined): string | undefined {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return undefined;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function resolveSiteUrl(): string {
  const configured = normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  if (process.env.NODE_ENV === "development") {
    return configured ?? "http://localhost:3000";
  }
  if (configured && !LOCAL_ORIGIN.test(configured)) return configured;

  const vercelProduction = normalizeOrigin(
    process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
  );
  if (vercelProduction && !LOCAL_ORIGIN.test(vercelProduction)) return vercelProduction;

  return PRODUCTION_ORIGIN;
}

export const site = {
  name: "Dr. Ahmed Gamal El-Borhamy",
  shortName: "Dr. Ahmed Gamal",
  url: resolveSiteUrl(),
  locales: ["en", "ar"] as const,
  defaultLocale: "en" as const,
  logoUrl:
    "https://lh3.googleusercontent.com/aida/AP1WRLs9iXfLy6rfYNrVIyz5Evr957eQ-aYI_9MCQvaxrCp4EkGoz48KVhHeZ6QVUSSV0tuzdVYrdvtRWQZMTrbJWj_4weLGV2hS7NRNGzlIZBJ1tBLXHizVBsB4pHo0aM7ZunpA6GjP49IFCi__oDU-rhNN3RvV2OAiCzI1sY5bSjocCpynO1z48ks3t7gGLPKyWFRv2nDqA91gdq4yKkZFlCcn-iSMR4sslMszTdTDz8U72ofj9_mCV1BScZtp",
} as const;
