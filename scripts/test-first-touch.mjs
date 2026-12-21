import assert from "node:assert/strict";
import {
  buildFirstTouch,
  firstTouchEventParams,
  hasExternalUtm,
  isInternalUtmSource,
  readUtmFromSearch,
} from "../lib/firstTouch.js";

assert.equal(isInternalUtmSource("resume_score"), true);
assert.equal(isInternalUtmSource("homepage"), true);
assert.equal(isInternalUtmSource("linkedin"), false);
assert.equal(hasExternalUtm({ utm_source: "linkedin" }), true);
assert.equal(hasExternalUtm({ utm_source: "resume_score" }), false);

const inbound = readUtmFromSearch(
  "?utm_source=linkedin&utm_medium=social&utm_campaign=apply-assistant-launch&utm_content=r4-apply-assistant"
);
assert.equal(inbound.utm_source, "linkedin");
assert.equal(inbound.utm_content, "r4-apply-assistant");

const captured = buildFirstTouch({
  search: "?utm_source=linkedin&utm_medium=social&utm_campaign=apply-assistant-launch&utm_content=r4-apply-assistant",
  pathname: "/apply-assistant",
  referrer: "https://www.linkedin.com/",
  now: 1_000,
});
assert.equal(captured.utm_source, "linkedin");
assert.equal(captured.landing_page, "/apply-assistant");
assert.equal(captured.expires_at, 1_000 + 30 * 24 * 60 * 60 * 1000);

const internal = buildFirstTouch({
  search: "?utm_source=resume_score&utm_campaign=homepage",
  pathname: "/",
  now: 1_000,
});
assert.equal(internal.utm_source, "");
assert.equal(internal.utm_campaign, "");

assert.deepEqual(firstTouchEventParams(captured), {
  utm_source: "linkedin",
  utm_medium: "social",
  utm_campaign: "apply-assistant-launch",
  utm_content: "r4-apply-assistant",
});

const storeUrl =
  "https://chromewebstore.google.com/detail/ecareer-design-apply-assi/bhpkcjgpknpgplgfcdcjjgbgnmfipkfd";
assert.equal(storeUrl.includes("chromewebstore.google.com/detail/ecareer-design-apply-assi"), true);

console.log("first-touch helpers ok");
