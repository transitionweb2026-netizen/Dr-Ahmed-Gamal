import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV === "development";

// Content-Security-Policy. Next.js inlines bootstrap scripts and Framer Motion
// sets inline styles, hence 'unsafe-inline' (no nonce-based rendering here,
// which would opt every page out of static generation). Images and the
// self-hosted videos come from Supabase Storage; embedded players are only
// allowed from the YouTube privacy-enhanced domain and Vimeo.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://lh3.googleusercontent.com https://images.unsplash.com https://*.supabase.co",
  "media-src 'self' blob: https://*.supabase.co",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${isDev ? " ws:" : ""}`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Dev-only build indicator badge: FloatingActionButtons and the hero
  // capsule both live bottom-end (right in EN), and the mobile nav trigger
  // lives top-end — bottom-start is the one corner clear of all of them.
  // No effect on production builds.
  devIndicators: {
    position: "bottom-left",
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      // Supabase Storage — admin-uploaded CMS images (src/components/admin/ImageUploadField.tsx).
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
    // Vercel's Image Optimization has a monthly source-image quota on this
    // plan; once exhausted, every new (uncached) optimized image request
    // 402s and renders blank. Serving images unoptimized bypasses that
    // limit entirely — no resizing/AVIF-WebP conversion, but every image
    // (old and new) always loads.
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    // Browsers request /favicon.ico by default; serve the generated icon.
    return [{ source: "/favicon.ico", destination: "/icon" }];
  },
  async redirects() {
    return [
      // The Blog page was renamed to Articles — preserve old links/bookmarks.
      { source: "/:locale/blog", destination: "/:locale/articles", permanent: true },
      { source: "/:locale/blog/:slug", destination: "/:locale/articles/:slug", permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
