// Wording the visitor has to check before any marketing follow-up.
// Stored on the lead row so the record matches what they saw.
export const MARKETING_CONSENT_TEXT =
  "Also send me a few career tips and offers from eCareer Design. Unsubscribe anytime.";

export const MARKETING_REPORT_NOTE = "We'll email your report either way.";

// Only an actual boolean true counts. A missing field, "true", or 1 does not.
export function isMarketingOptIn(value) {
  return value === true;
}

export function nurtureLeadRecord(email, sourceTool, now = new Date()) {
  return {
    email,
    source_tool: sourceTool,
    marketing_consent: true,
    consent_at: now.toISOString(),
    consent_text: MARKETING_CONSENT_TEXT,
    // A checked box is a new yes. It clears an earlier unsubscribe.
    unsubscribed_at: null,
  };
}

// Day-2 and day-5 mail is marketing. Skip anyone who did not opt in,
// who later unsubscribed, or who has no working opt-out link.
export function maySendNurture(lead) {
  return Boolean(
    lead
    && lead.marketing_consent === true
    && !lead.unsubscribed_at
    && lead.unsubscribe_token
  );
}
