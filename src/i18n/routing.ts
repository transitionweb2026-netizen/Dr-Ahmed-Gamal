import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "always",
  // hreflang alternates (incl. x-default) are emitted in each page's <head>
  // by buildMetadata (src/lib/seo.ts) with absolute production URLs. Turning
  // off next-intl's duplicate `Link` response header avoids a second,
  // conflicting set (its x-default pointed at the redirecting "/").
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
