import { createClient } from "@supabase/supabase-js";
import { isMarketingOptIn, nurtureLeadRecord } from "./marketingConsent.mjs";

// The report email is sent by the caller either way. This only adds the
// person to the marketing audience and the nurture table when they checked
// the box. Failures are logged and swallowed so a list error cannot block
// the report they asked for.
export async function recordMarketingOptIn({ resend, email, marketingOptIn, sourceTool }) {
  if (!isMarketingOptIn(marketingOptIn)) return;

  try {
    if (resend && process.env.RESEND_AUDIENCE_ID) {
      const audienceId = process.env.RESEND_AUDIENCE_ID;
      try {
        await resend.contacts.create({ email, audienceId, unsubscribed: false });
      } catch (createErr) {
        try {
          // The contact may already exist, including after an earlier unsubscribe.
          await resend.contacts.update({ email, audienceId, unsubscribed: false });
        } catch (updateErr) {
          console.error("Resend contact opt-in failed (non-fatal):", updateErr);
        }
      }
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    const { error } = await supabaseAdmin
      .from("email_nurture_leads")
      .upsert(nurtureLeadRecord(email, sourceTool), { onConflict: "email" });
    if (error) console.error("email_nurture_leads upsert failed (non-fatal):", error);
  } catch (e) {
    console.error("email_nurture_leads upsert failed (non-fatal):", e);
  }
}
