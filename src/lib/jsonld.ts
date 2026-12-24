import { site } from "@/constants/site";
import type { getContactInfo } from "@/services/contactInfo";
import type { Article, FaqItem, Video } from "@/types/content";

type Locale = "en" | "ar";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JsonLd = Record<string, any>;

function absoluteUrl(path: string): string {
  return `${site.url}${path}`;
}

/** Combined Physician + MedicalBusiness schema, rendered site-wide from the
 * root layout — takes the already-CMS-resolved contact info (with its own
 * static-fallback baked in) rather than importing the static constant
 * directly, so this stays in sync with whatever's edited in the CMS. */
export function buildPhysicianSchema(
  locale: Locale,
  contactInfo: Awaited<ReturnType<typeof getContactInfo>>,
): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": ["Physician", "MedicalBusiness"],
    name: site.name,
    image: site.logoUrl,
    url: absoluteUrl(`/${locale}`),
    telephone: contactInfo.phone.display,
    email: contactInfo.email.display,
    medicalSpecialty: "PlasticSurgery",
    address: {
      "@type": "PostalAddress",
      streetAddress: contactInfo.address[locale],
      addressCountry: "EG",
    },
    openingHoursSpecification: contactInfo.workingHours
      .filter((entry) => entry.hours.en.toLowerCase() !== "closed")
      .map((entry) => {
        const days = parseDays(entry.days.en);
        const hours = parseHours(entry.hours.en);
        if (!days || !hours) return null;
        return {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: days.map((day) => `https://schema.org/${day}`),
          opens: hours.opens,
          closes: hours.closes,
          description: entry.hours[locale],
        };
      })
      .filter((spec) => spec !== null),
  };
}

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

function dayIndex(token: string): number {
  const t = token.trim().toLowerCase().slice(0, 3);
  return WEEK.findIndex((day) => day.toLowerCase().startsWith(t));
}

/** "Sunday – Thursday" / "Saturday" / "Mon, Wed & Fri" → schema.org day names; null if unparseable. */
function parseDays(text: string): string[] | null {
  const days: string[] = [];
  for (const part of text.split(/,|&|\band\b/i)) {
    const range = part.split(/\s*(?:–|—|-|\bto\b)\s*/i).filter(Boolean);
    if (range.length === 1) {
      const i = dayIndex(range[0]);
      if (i < 0) return null;
      days.push(WEEK[i]);
    } else if (range.length === 2) {
      const start = dayIndex(range[0]);
      const end = dayIndex(range[1]);
      if (start < 0 || end < 0) return null;
      for (let i = start; ; i = (i + 1) % 7) {
        days.push(WEEK[i]);
        if (i === end) break;
      }
    } else {
      return null;
    }
  }
  return days.length ? days : null;
}

function to24h(hour: string, minute: string, meridiem: string): string {
  let h = Number(hour) % 12;
  if (meridiem.toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${minute}`;
}

/** "10:00 AM – 8:00 PM" → { opens: "10:00", closes: "20:00" }; null if unparseable. */
function parseHours(text: string): { opens: string; closes: string } | null {
  const match = text.match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*(?:–|—|-|to)\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  return { opens: to24h(match[1], match[2], match[3]), closes: to24h(match[4], match[5], match[6]) };
}

export function buildBreadcrumbSchema(items: { name: string; path: string }[], locale: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(`/${locale}${item.path}`),
    })),
  };
}

export function buildFaqPageSchema(items: FaqItem[], locale: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question[locale],
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer[locale],
      },
    })),
  };
}

export function buildBlogPostingSchema(article: Article, locale: Locale): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title[locale],
    description: article.excerpt[locale],
    image: article.image,
    datePublished: article.publishedAt,
    author: {
      "@type": "Person",
      name: site.name,
    },
    publisher: {
      "@type": "Organization",
      name: site.name,
      logo: { "@type": "ImageObject", url: site.logoUrl },
    },
    mainEntityOfPage: absoluteUrl(`/${locale}/articles/${article.slug}`),
  };
}

/**
 * VideoObject for a playable video. Returns null when there is no real video
 * source or no known upload date (both required by Google), rather than
 * emitting incomplete structured data.
 */
export function buildVideoObjectSchema(video: Video, locale: Locale): JsonLd | null {
  if (!video.uploadedAt) return null;

  const schema: JsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.title[locale],
    description: video.title[locale],
    thumbnailUrl: video.thumbnail.startsWith("/") ? absoluteUrl(video.thumbnail) : video.thumbnail,
    uploadDate: video.uploadedAt,
  };

  if (video.videoUrl) {
    schema.contentUrl = video.videoUrl;
  } else if (video.youtubeId) {
    schema.embedUrl = `https://www.youtube-nocookie.com/embed/${video.youtubeId}`;
  } else if (video.vimeoId) {
    schema.embedUrl = `https://player.vimeo.com/video/${video.vimeoId}`;
  } else {
    return null;
  }

  return schema;
}
