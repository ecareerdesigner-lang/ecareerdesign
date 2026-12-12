import { createClient } from "@supabase/supabase-js";
import { logError } from "@/lib/logError.js";
import { maySendNurture } from "@/lib/marketingConsent.mjs";

export const dynamic = "force-dynamic";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const SITE_URL = "https://www.ecareerdesign.net";
const MAILING_ADDRESS = "eCareer Design, 110 Kingshall Rd, Mooresville, NC 28117";

function unsubscribeUrl(token) {
  return `${SITE_URL}/api/unsubscribe?token=${token}`;
}

// Every marketing email must carry a working opt-out link and the sender's
// postal address, so the footer is added here rather than in each template.
function withFooter(text, token) {
  return `${text}

--
You're getting this because you asked for career tips and offers from eCareer Design.
Unsubscribe: ${unsubscribeUrl(token)}

${MAILING_ADDRESS}`;
}

function day2Email() {
  return {
    subject: "Fix your resume's top issue, free",
    text: `You checked your resume. Now fix the biggest problem it showed you.

1. Open the free resume checker and upload your resume again.
2. Tap "Fix these free". The builder fills in your details from your resume.
3. Check every field, fix the weak spots, and generate your new resume.

Start here: ${SITE_URL}/ats-checker?utm_source=email&utm_medium=nurture&utm_campaign=day2

A free account includes 2 resume generations.

- eCareer Design`,
  };
}

function day5Email() {
  return {
    subject: "Applying to more than one job?",
    text: `Each job posting asks for something a little different, so one resume rarely fits them all.

The 30-day pass is $15.99, one time, with no auto-renew. It removes the free limits on resumes, cover letters, and job tailoring, and includes the Premium features such as Interview Coach.

Prefer monthly? Premium is $9.99/month, cancel anytime.

See the plans: ${SITE_URL}/pricing?utm_source=email&utm_medium=nurture&utm_campaign=day5

- eCareer Design`,
  };
}

async function sendNurtureEmail(resend, lead, content) {
  return resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL,
    to: lead.email,
    subject: content.subject,
    text: withFooter(content.text, lead.unsubscribe_token),
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl(lead.unsubscribe_token)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

async function selectWithRetry(buildQuery, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const { data, error } = await buildQuery();
    if (!error) return data;
    lastError = error;
    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  throw lastError;
}

// Kill switch. Day-2 and day-5 nurture emails are paused until leads in
// email_nurture_leads have a consent record. Set this to false to send again.
// The daily job-match cron is a different route and is not affected.
const NURTURE_EMAILS_PAUSED = true;

export async function GET(request) {
  if (NURTURE_EMAILS_PAUSED) {
    return Response.json({
      success: true,
      paused: true,
      reason: "Nurture emails are paused until lead consent is recorded.",
      day2Sent: 0,
      day5Sent: 0,
    });
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) {
    return Response.json({ error: "Email delivery isn't configured yet." }, { status: 500 });
  }

  const { Resend } = await import("resend");
  const resend = new Resend(process.env.RESEND_API_KEY);

  let day2Sent = 0;
  let day5Sent = 0;

  try {
    // marketing_consent is required. If the column is missing, this query
    // throws and the handler sends nothing, rather than emailing people
    // who never opted in.
    const day2Leads = await selectWithRetry(() =>
      supabaseAdmin
        .from("email_nurture_leads")
        .select("id, email, unsubscribe_token, marketing_consent, unsubscribed_at")
        .eq("marketing_consent", true)
        .is("unsubscribed_at", null)
        .is("day2_sent_at", null)
        .lte("captured_at", new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString())
    );

    for (const lead of day2Leads || []) {
      try {
        if (!maySendNurture(lead)) continue;
        await sendNurtureEmail(resend, lead, day2Email());
        await supabaseAdmin
          .from("email_nurture_leads")
          .update({ day2_sent_at: new Date().toISOString() })
          .eq("id", lead.id);
        day2Sent++;
      } catch (e) {
        console.error(`day2 nurture email failed for ${lead.email}:`, e);
        await logError({ source: "server", feature: "cron-send-nurture-emails", message: e.message, context: { stage: "day2", leadId: lead.id } });
      }
    }

    const day5Leads = await selectWithRetry(() =>
      supabaseAdmin
        .from("email_nurture_leads")
        .select("id, email, unsubscribe_token, marketing_consent, unsubscribed_at")
        .eq("marketing_consent", true)
        .is("unsubscribed_at", null)
        .is("day5_sent_at", null)
        .lte("captured_at", new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString())
    );

    for (const lead of day5Leads || []) {
      try {
        if (!maySendNurture(lead)) continue;
        await sendNurtureEmail(resend, lead, day5Email());
        await supabaseAdmin
          .from("email_nurture_leads")
          .update({ day5_sent_at: new Date().toISOString() })
          .eq("id", lead.id);
        day5Sent++;
      } catch (e) {
        console.error(`day5 nurture email failed for ${lead.email}:`, e);
        await logError({ source: "server", feature: "cron-send-nurture-emails", message: e.message, context: { stage: "day5", leadId: lead.id } });
      }
    }

    return Response.json({ success: true, day2Sent, day5Sent });
  } catch (e) {
    console.error("send-nurture-emails cron failed:", e);
    await logError({ source: "server", feature: "cron-send-nurture-emails", message: e.message, stack: e.stack, context: { stage: "top-level" } });
    return Response.json({ error: e.message }, { status: 500 });
  }
}