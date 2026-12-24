import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

/**
 * /admin is a separate, non-localized route tree (outside [locale]) — it
 * bypasses next-intl entirely and instead gets its Supabase auth session
 * cookie refreshed on every request, per @supabase/ssr's standard
 * middleware pattern.
 */
async function refreshAdminSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export default function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/admin")) {
    return refreshAdminSession(request);
  }
  return intlMiddleware(request);
}

export const config = {
  // `icon` / `apple-icon` are the root metadata image routes (src/app/icon.tsx,
  // src/app/apple-icon.tsx). They have no file extension, so without this
  // exclusion next-intl redirected /icon → /en/icon (a 404) and the favicon
  // never loaded.
  matcher: ["/((?!api|_next|_vercel|icon|apple-icon|.*\\..*).*)"],
};
