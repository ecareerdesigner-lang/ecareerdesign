// gtag treats these event parameter names as campaign attribution. A value
// sent under one of them can replace the session source or medium, which is
// how sessions were credited to "homepage", "resume_score", and "dashboard".
// Entry-point labels belong on a name GA4 does not reserve, such as entry_point.
const ATTRIBUTION_PARAM_NAMES = new Set([
  "source",
  "medium",
  "campaign",
  "campaign_id",
  "campaign_source",
  "campaign_medium",
  "campaign_name",
  "campaign_term",
  "campaign_content",
  "term",
  "content",
  "gclid",
  "dclid",
  "gclsrc",
  "gad_source",
  "srsltid",
  "wbraid",
  "gbraid",
]);

export function omitAttributionParams(params) {
  const safe = {};
  for (const [key, value] of Object.entries(params || {})) {
    if (!ATTRIBUTION_PARAM_NAMES.has(key)) safe[key] = value;
  }
  return safe;
}

export function trackEvent(name, params) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  // cws_click is specified to carry first-touch utm_* values. Those names are
  // not in the reserved list above; sending them records the original campaign
  // on the click without using the bare source/medium/campaign keys.
  window.gtag("event", name, omitAttributionParams(params));
}
