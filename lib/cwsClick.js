import { firstTouchEventParams, readStoredFirstTouch } from "./firstTouch";
import { planStatusFromProfile } from "./planStatus";
import { trackEvent } from "./analytics";

export const CWS_HOST_PATH = "chromewebstore.google.com/detail/ecareer-design-apply-assi";

export function isChromeWebStoreUrl(href) {
  if (!href) return false;
  try {
    const url = new URL(href, typeof window !== "undefined" ? window.location.origin : "https://www.ecareerdesign.net");
    return `${url.hostname}${url.pathname}`.includes(CWS_HOST_PATH);
  } catch {
    return String(href).includes(CWS_HOST_PATH);
  }
}

export function inferLinkLocation(anchor) {
  const tagged = anchor?.getAttribute?.("data-cws-location");
  if (tagged) return tagged;
  const path = typeof window !== "undefined" ? window.location.pathname : "";
  if (path.startsWith("/apply-assistant")) return "apply_assistant_control_link";
  if (path.startsWith("/pricing")) return "pricing_premium_card";
  if (path === "/" || path === "") return "dashboard_premium";
  return "unknown";
}

let planStatusCache = "unknown";
let planStatusReady = false;

export function setCachedPlanStatus(status) {
  planStatusCache = status || "unknown";
  planStatusReady = true;
}

export function getCachedPlanStatus() {
  return planStatusReady ? planStatusCache : "unknown";
}

export async function resolvePlanStatus(supabase) {
  if (!supabase) {
    setCachedPlanStatus("anonymous");
    return "anonymous";
  }
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setCachedPlanStatus("anonymous");
      return "anonymous";
    }
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("is_premium, premium_until, grandfathered")
      .eq("id", user.id)
      .maybeSingle();
    if (error) {
      setCachedPlanStatus("unknown");
      return "unknown";
    }
    const status = planStatusFromProfile({ loggedIn: true, profile: profile || null, authChecked: true });
    setCachedPlanStatus(profile ? status : "unknown");
    return getCachedPlanStatus();
  } catch {
    setCachedPlanStatus("unknown");
    return "unknown";
  }
}

export function buildCwsClickParams(anchor) {
  const href = anchor?.href || "";
  const firstTouch = firstTouchEventParams(readStoredFirstTouch());
  return {
    link_location: inferLinkLocation(anchor),
    page_path: typeof window !== "undefined" ? window.location.pathname : "",
    plan_status: getCachedPlanStatus(),
    link_url: href,
    ...firstTouch,
  };
}

export function trackCwsClick(anchor) {
  trackEvent("cws_click", buildCwsClickParams(anchor));
}

export function installCwsClickListener() {
  if (typeof window === "undefined" || window.__ecdCwsClickBound) return;
  window.__ecdCwsClickBound = true;

  const onClick = (event) => {
    const anchor = event.target?.closest?.("a[href]");
    if (!anchor || !isChromeWebStoreUrl(anchor.href)) return;
    trackCwsClick(anchor);
  };

  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
}
