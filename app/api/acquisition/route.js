import { createClient } from "@supabase/supabase-js";
import { clip, isInternalUtmSource } from "@/lib/firstTouch";

export const dynamic = "force-dynamic";

function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
    global: { fetch: (input, init = {}) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

function cleanUtm(value) {
  const text = clip(value);
  return text || null;
}

export async function POST(req) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) {
      return Response.json({ ok: false }, { status: 500 });
    }

    const header = req.headers.get("authorization") || "";
    const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
    if (!token) return Response.json({ error: "Authentication required" }, { status: 401 });

    const userRes = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!userRes.ok) return Response.json({ error: "Invalid session" }, { status: 401 });
    const user = await userRes.json();
    if (!user?.id) return Response.json({ error: "Invalid session" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    let utmSource = cleanUtm(body.utm_source || body.acquisition_source);
    if (utmSource && isInternalUtmSource(utmSource)) utmSource = null;
    const utmMedium = utmSource ? cleanUtm(body.utm_medium) : null;
    const utmCampaign = utmSource ? cleanUtm(body.utm_campaign || body.acquisition_campaign) : null;
    const utmContent = utmSource ? cleanUtm(body.utm_content) : null;
    const landingPage = cleanUtm(body.landing_page || body.acquisition_landing_page);
    const referrer = cleanUtm(body.referrer);

    const db = admin();
    const { data: profile } = await db
      .from("profiles")
      .select("id, acquisition_source, acquisition_campaign, acquisition_landing_page")
      .eq("id", user.id)
      .maybeSingle();

    const alreadyAttributed = !!(profile?.acquisition_source || profile?.acquisition_campaign || profile?.acquisition_landing_page);

    if (!profile) {
      await db.from("profiles").insert({
        id: user.id,
        is_premium: false,
        acquisition_source: utmSource,
        acquisition_campaign: utmCampaign,
        acquisition_landing_page: landingPage,
      });
    } else if (!alreadyAttributed) {
      await db
        .from("profiles")
        .update({
          acquisition_source: utmSource,
          acquisition_campaign: utmCampaign,
          acquisition_landing_page: landingPage,
        })
        .eq("id", user.id);
    }

    if (!alreadyAttributed) {
      const { data: existingEvent } = await db
        .from("funnel_events")
        .select("id")
        .eq("user_id", user.id)
        .eq("event_name", "first_touch")
        .limit(1)
        .maybeSingle();
      if (!existingEvent) {
        await db.from("funnel_events").insert({
          user_id: user.id,
          event_name: "first_touch",
          page: landingPage,
          source: utmSource,
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
          utm_content: utmContent,
          metadata: referrer ? { referrer } : {},
        });
      }
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}
