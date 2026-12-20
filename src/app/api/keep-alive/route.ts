import { getSupabasePublicClient } from "@/lib/supabase/public";

/**
 * Daily keep-alive ping, run by the Vercel Cron in vercel.json.
 *
 * Supabase pauses Free-plan projects after 7 days without database activity.
 * A paused project takes the CMS down with it: /admin shows no data, every
 * Storage-hosted image breaks, and the public pages drop back to the older
 * bundled fallback content. One tiny read a day keeps the project active.
 *
 * If CRON_SECRET is set in Vercel, Vercel sends it as a Bearer token on cron
 * requests and anything else is rejected. Without it the route still only
 * performs a single harmless read.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const supabase = getSupabasePublicClient();
  if (!supabase) {
    return Response.json({ ok: false, error: "supabase not configured" }, { status: 500 });
  }

  const { error } = await supabase.from("site_settings").select("id").limit(1);
  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 503 });
  }

  return Response.json({ ok: true, at: new Date().toISOString() });
}
