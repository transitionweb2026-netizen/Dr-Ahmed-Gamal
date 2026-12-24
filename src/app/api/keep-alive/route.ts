import { timingSafeEqual } from "node:crypto";
import { getSupabasePublicClient } from "@/lib/supabase/public";

/**
 * Daily keep-alive ping, run by the Vercel Cron in vercel.json.
 *
 * Supabase pauses Free-plan projects after 7 days without database activity.
 * A paused project takes the CMS down with it: /admin shows no data, every
 * Storage-hosted image breaks, and the public pages drop back to the older
 * bundled fallback content. One tiny read a day keeps the project active.
 *
 * Vercel sends the CRON_SECRET environment variable as a Bearer token on
 * cron requests. Every other request is rejected — and in production the
 * route refuses to run at all if CRON_SECRET is not configured, so it can't
 * be used by anyone else to generate traffic.
 */

const NO_STORE = { "Cache-Control": "no-store" };

function isAuthorized(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers: NO_STORE });
    }
  } else if (!isAuthorized(request.headers.get("authorization"), secret)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return Response.json({ ok: false, error: "not configured" }, { status: 500, headers: NO_STORE });
  }

  const { error } = await supabase.from("site_settings").select("id").limit(1);
  if (error) {
    console.error("keep-alive: Supabase read failed", error.message);
    return Response.json({ ok: false, error: "upstream error" }, { status: 503, headers: NO_STORE });
  }

  return Response.json({ ok: true }, { headers: NO_STORE });
}
