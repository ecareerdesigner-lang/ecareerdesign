import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  MARKETING_CONSENT_TEXT,
  MARKETING_REPORT_NOTE,
  isMarketingOptIn,
  nurtureLeadRecord,
  maySendNurture,
} from "./marketingConsent.mjs";

const CONSENT_COPY =
  "Also send me a few career tips and offers from eCareer Design. Unsubscribe anytime.";

test("checkbox wording is the agreed sentence and makes no outcome promises", () => {
  assert.equal(MARKETING_CONSENT_TEXT, CONSENT_COPY);
  assert.equal(MARKETING_REPORT_NOTE, "We'll email your report either way.");
  for (const word of ["job", "interview", "salary", "hired"]) {
    assert.equal(MARKETING_CONSENT_TEXT.toLowerCase().includes(word), false);
    assert.equal(MARKETING_REPORT_NOTE.toLowerCase().includes(word), false);
  }
});

test("only a boolean true is marketing consent", () => {
  assert.equal(isMarketingOptIn(true), true);
  for (const value of [false, undefined, null, "true", 1, "on", 0, ""]) {
    assert.equal(isMarketingOptIn(value), false, `expected ${JSON.stringify(value)} to be declined`);
  }
});

test("an opted-in lead stores consent, the time, and the checkbox wording", () => {
  const now = new Date("2026-12-12T15:00:00.000Z");
  assert.deepEqual(nurtureLeadRecord("a@example.com", "ats_checker", now), {
    email: "a@example.com",
    source_tool: "ats_checker",
    marketing_consent: true,
    consent_at: "2026-12-12T15:00:00.000Z",
    consent_text: CONSENT_COPY,
    unsubscribed_at: null,
  });
  assert.equal(nurtureLeadRecord("b@example.com", "resume_job_match", now).source_tool, "resume_job_match");
});

test("the nurture cron predicate skips anyone without consent", () => {
  const ok = { marketing_consent: true, unsubscribed_at: null, unsubscribe_token: "token" };
  assert.equal(maySendNurture(ok), true);
  assert.equal(maySendNurture({ ...ok, marketing_consent: false }), false);
  assert.equal(maySendNurture({ ...ok, marketing_consent: undefined }), false);
  assert.equal(maySendNurture({ ...ok, unsubscribed_at: "2026-01-01T00:00:00.000Z" }), false);
  assert.equal(maySendNurture({ ...ok, unsubscribe_token: null }), false);
  assert.equal(maySendNurture({ ...ok, unsubscribe_token: "" }), false);
  assert.equal(maySendNurture(null), false);
});

test("capture routes and the cron cannot record or send without the consent gate", () => {
  const root = new URL("..", import.meta.url);
  const resumeRoute = fs.readFileSync(new URL("app/api/send-resume-score-email/route.js", root), "utf8");
  const matchRoute = fs.readFileSync(new URL("app/api/send-match-score-email/route.js", root), "utf8");
  const cron = fs.readFileSync(new URL("app/api/cron/send-nurture-emails/route.js", root), "utf8");
  const recorder = fs.readFileSync(new URL("lib/recordMarketingOptIn.js", root), "utf8");

  for (const src of [resumeRoute, matchRoute]) {
    assert.match(src, /recordMarketingOptIn\(/);
    assert.equal(src.includes('.insert({ email'), false);
    assert.equal(src.includes("unsubscribed: false"), false);
  }

  const guardAt = recorder.indexOf("if (!isMarketingOptIn(marketingOptIn)) return;");
  const writeAt = recorder.indexOf('from("email_nurture_leads")');
  assert.ok(guardAt !== -1 && writeAt !== -1 && guardAt < writeAt);

  assert.match(cron, /\.eq\("marketing_consent", true\)/);
  assert.match(cron, /maySendNurture\(lead\)/);
  assert.equal(cron.includes("you requested a free resume report"), false);
});

test("every email capture starts with the box unchecked", () => {
  const root = new URL("..", import.meta.url);
  const files = [
    "app/ats-checker/ATSCheckerTool.jsx",
    "app/resume-job-match/ResumeJobMatchTool.jsx",
    "components/ECareerDesign.jsx",
    "components/public/MarketingOptInField.jsx",
  ];
  for (const file of files) {
    const src = fs.readFileSync(new URL(file, root), "utf8");
    assert.match(src, /useState\(false\)|checked = false/, `${file} must default the box to unchecked`);
    assert.match(src, /MarketingOptInField/);
    assert.equal(src.includes("defaultChecked"), false, `${file} must not use defaultChecked`);
  }
});
