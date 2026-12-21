// First-touch campaign capture. Saved once per browser for 30 days so a later
// internal navigation, short-link hop, or direct return visit cannot replace
// the original external campaign.

export const FIRST_TOUCH_KEY = "ecd_first_touch_v1";
export const FIRST_TOUCH_COOKIE = "ecd_ft";
export const FIRST_TOUCH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

// Labels the site itself has used as utm_source. These are not campaigns.
export const INTERNAL_UTM_SOURCES = new Set([
  "homepage",
  "resume_score",
  "dashboard",
  "ats_checker",
  "deep_link",
  "quiz",
]);

const MAX_LEN = 200;

export function clip(value) {
  if (value == null) return "";
  return String(value).trim().slice(0, MAX_LEN);
}

export function isInternalUtmSource(source) {
  return INTERNAL_UTM_SOURCES.has(clip(source).toLowerCase());
}

export function hasExternalUtm(params) {
  const source = clip(params?.utm_source);
  if (!source) return false;
  return !isInternalUtmSource(source);
}

export function readUtmFromSearch(search) {
  const params = new URLSearchParams(search || "");
  const utm = {};
  for (const key of UTM_KEYS) {
    const value = clip(params.get(key));
    if (value) utm[key] = value;
  }
  return utm;
}

export function emptyFirstTouch() {
  return {
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_content: "",
    landing_page: "",
    referrer: "",
    captured_at: 0,
    expires_at: 0,
  };
}

export function isFirstTouchFresh(record, now = Date.now()) {
  return !!record && Number(record.expires_at) > now;
}

export function buildFirstTouch({ search, pathname, referrer, now = Date.now() } = {}) {
  const utm = readUtmFromSearch(search);
  const external = hasExternalUtm(utm);
  return {
    utm_source: external ? utm.utm_source || "" : "",
    utm_medium: external ? utm.utm_medium || "" : "",
    utm_campaign: external ? utm.utm_campaign || "" : "",
    utm_content: external ? utm.utm_content || "" : "",
    landing_page: clip(pathname || "/"),
    referrer: clip(referrer || ""),
    captured_at: now,
    expires_at: now + FIRST_TOUCH_TTL_MS,
  };
}

function parseRecord(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      utm_source: clip(parsed.utm_source),
      utm_medium: clip(parsed.utm_medium),
      utm_campaign: clip(parsed.utm_campaign),
      utm_content: clip(parsed.utm_content),
      landing_page: clip(parsed.landing_page),
      referrer: clip(parsed.referrer),
      captured_at: Number(parsed.captured_at) || 0,
      expires_at: Number(parsed.expires_at) || 0,
    };
  } catch {
    return null;
  }
}

function readCookie(name) {
  if (typeof document === "undefined") return "";
  const parts = document.cookie ? document.cookie.split("; ") : [];
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq) === name) return decodeURIComponent(part.slice(eq + 1));
  }
  return "";
}

function writeCookie(name, value, expiresAt) {
  if (typeof document === "undefined") return;
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function readStoredFirstTouch(now = Date.now()) {
  if (typeof window === "undefined") return null;
  let record = null;
  try {
    record = parseRecord(window.localStorage.getItem(FIRST_TOUCH_KEY));
  } catch {
    record = null;
  }
  if (!isFirstTouchFresh(record, now)) {
    record = parseRecord(readCookie(FIRST_TOUCH_COOKIE));
  }
  return isFirstTouchFresh(record, now) ? record : null;
}

export function writeStoredFirstTouch(record) {
  if (typeof window === "undefined" || !record) return record;
  const raw = JSON.stringify(record);
  try {
    window.localStorage.setItem(FIRST_TOUCH_KEY, raw);
  } catch {
    // Private mode can block localStorage; the cookie is the fallback.
  }
  try {
    writeCookie(FIRST_TOUCH_COOKIE, raw, record.expires_at);
  } catch {
    // Cookie writes can fail in locked-down browsers.
  }
  return record;
}

// Capture on landing. An existing unexpired record is never overwritten,
// including by later internal UTMs or a HeyCatch short-link stamp.
export function captureFirstTouch(now = Date.now()) {
  if (typeof window === "undefined") return null;
  const existing = readStoredFirstTouch(now);
  if (existing) return existing;
  const record = buildFirstTouch({
    search: window.location.search,
    pathname: window.location.pathname,
    referrer: document.referrer || "",
    now,
  });
  return writeStoredFirstTouch(record);
}

export function firstTouchEventParams(record = readStoredFirstTouch()) {
  if (!record) return {};
  const params = {};
  for (const key of UTM_KEYS) {
    if (record[key]) params[key] = record[key];
  }
  return params;
}

export function acquisitionFromFirstTouch(record = readStoredFirstTouch()) {
  if (!record) return null;
  return {
    acquisition_source: record.utm_source || null,
    acquisition_campaign: record.utm_campaign || null,
    acquisition_landing_page: record.landing_page || null,
    utm_source: record.utm_source || null,
    utm_medium: record.utm_medium || null,
    utm_campaign: record.utm_campaign || null,
    utm_content: record.utm_content || null,
    landing_page: record.landing_page || null,
    referrer: record.referrer || null,
  };
}

// Inline snippet for beforeInteractive. Kept in sync with the functions above
// so capture happens before HeyCatch strips short-link UTMs after 1 second.
export const FIRST_TOUCH_BOOT_SCRIPT = `(function(){
  try {
    var KEY=${JSON.stringify(FIRST_TOUCH_KEY)};
    var COOKIE=${JSON.stringify(FIRST_TOUCH_COOKIE)};
    var TTL=${FIRST_TOUCH_TTL_MS};
    var INTERNAL={homepage:1,resume_score:1,dashboard:1,ats_checker:1,deep_link:1,quiz:1};
    function clip(v){return v==null?"":String(v).trim().slice(0,200);}
    function parse(raw){try{var p=JSON.parse(raw);return p&&typeof p==="object"?p:null;}catch(e){return null;}}
    function readCookie(){
      var parts=document.cookie?document.cookie.split("; "):[];
      for(var i=0;i<parts.length;i++){
        var eq=parts[i].indexOf("=");
        if(eq!==-1&&parts[i].slice(0,eq)===COOKIE) return decodeURIComponent(parts[i].slice(eq+1));
      }
      return "";
    }
    var now=Date.now();
    var existing=null;
    try{existing=parse(localStorage.getItem(KEY));}catch(e){}
    if(!existing||!(Number(existing.expires_at)>now)) existing=parse(readCookie());
    if(existing&&Number(existing.expires_at)>now) return;
    var params=new URLSearchParams(location.search);
    var source=clip(params.get("utm_source"));
    var external=!!source&&!INTERNAL[source.toLowerCase()];
    var record={
      utm_source:external?source:"",
      utm_medium:external?clip(params.get("utm_medium")):"",
      utm_campaign:external?clip(params.get("utm_campaign")):"",
      utm_content:external?clip(params.get("utm_content")):"",
      landing_page:clip(location.pathname||"/"),
      referrer:clip(document.referrer||""),
      captured_at:now,
      expires_at:now+TTL
    };
    var raw=JSON.stringify(record);
    try{localStorage.setItem(KEY,raw);}catch(e){}
    var maxAge=Math.max(0,Math.floor(TTL/1000));
    document.cookie=COOKIE+"="+encodeURIComponent(raw)+"; Path=/; Max-Age="+maxAge+"; SameSite=Lax";
  } catch (e) {}
})();`;
