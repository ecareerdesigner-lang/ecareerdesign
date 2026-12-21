import { pageMeta } from "../../lib/seo";
import { PublicShell, PageHero, Page, Steps, CtaBand } from "../../components/public/Blocks";

const STORE_URL =
  "https://chromewebstore.google.com/detail/ecareer-design-apply-assi/bhpkcjgpknpgplgfcdcjjgbgnmfipkfd";

// This page does not use the sitewide footer sentence, which names specific
// agencies. The line below is the one approved for this page.
const PAGE_FOOTER =
  "eCareer Design is an independent product and is not affiliated with any government agency.";

export const metadata = pageMeta({
  title: "Apply Assistant Chrome Extension | eCareer Design",
  description:
    "Premium Chrome extension that finds roles for your resume, drafts a tailored resume and cover letter, and fills forms only after you review and approve them.",
  path: "/apply-assistant",
  ogTitle: "eCareer Design Apply Assistant",
  ogDescription:
    "A Chrome extension included with Premium. Find roles that fit your resume, draft each application, and approve every form yourself.",
});

const STEPS = [
  {
    title: "Check your resume, free",
    body: "Run the free resume check. No account is required.",
  },
  {
    title: "Save your resume",
    body: "Create a free account and save your resume there. The extension uses that saved resume.",
  },
  {
    title: "Choose Premium or a pass",
    body: "Premium is $9.99/mo and renews monthly until you cancel. The 30-day pass is $15.99 one time, with no auto-renew. Both include this extension.",
  },
  {
    title: "Add the extension and connect it",
    body: "Add eCareer Design Apply Assistant in Chrome, then connect it with a one-time code from your Dashboard.",
  },
];

function Actions({ onDark, location }) {
  const secondary = onDark ? "np-btn np-btn-line" : "np-btn np-btn-gh";
  return (
    <div className="np-ph-actions aa-actions">
      <a className="np-btn np-btn-or" href="/ats-checker">Check your resume free</a>
      <a className={secondary} href={STORE_URL} target="_blank" rel="noopener noreferrer" data-cws-location={location}>Add to Chrome</a>
      <a className={secondary} href="/pricing">See plans</a>
    </div>
  );
}

function ReviewBanner() {
  return (
    <figure className="aa-figure">
      <div className="aa-banner" aria-hidden="true">
        <div className="aa-flag">Illustrative example</div>
        <div className="aa-hd">eCareer Design: review before you send</div>
        <div className="aa-bd">
          <p>Filled 4 fields and attached your tailored resume. Nothing has been sent.</p>
          <div className="aa-warn">
            <b>Needs your answer:</b>
            <ul>
              <li>Work authorization</li>
            </ul>
          </div>
          <label>
            <span className="aa-box" />
            <span>I reviewed every field and attachment on this page.</span>
          </label>
        </div>
        <div className="aa-row">
          <span className="aa-no">Dismiss</span>
          <span className="aa-go">Approve &amp; submit</span>
        </div>
      </div>
      <figcaption>Illustrative example of the review banner. Not a screenshot of a real application.</figcaption>
    </figure>
  );
}

export default function ApplyAssistantPage() {
  return (
    <PublicShell disclaimer={PAGE_FOOTER}>
      <style dangerouslySetInnerHTML={{ __html: PAGE_CSS }} />
      <PageHero
        eyebrow="eCareer Design Apply Assistant"
        title="Apply faster, and still approve every application yourself."
        lead="The eCareer Design Apply Assistant is a Chrome extension, included with Premium and the 30-day pass. It finds roles that fit your saved resume, drafts a tailored resume and cover letter for each, and fills application forms. Nothing is submitted until you review it and approve it."
        img="/landing/desk.jpg"
      >
        <Actions onDark location="apply_assistant_hero" />
        <p className="np-small">Premium is $9.99/mo and renews until you cancel. The 30-day pass is $15.99, with no auto-renew.</p>
      </PageHero>

      <Page>
        <section aria-labelledby="benefits-heading">
          <h2 className="np-h2" id="benefits-heading">What it does</h2>
          <div className="np-grid aa-benefits">
            <article className="np-card">
              <h3>Find roles that fit</h3>
              <p>It ranks postings against your saved resume with a match score and short, plain-language reasons. You can also score a job page you already have open.</p>
            </article>
            <article className="np-card">
              <h3>A resume and cover letter for each job</h3>
              <p>It drafts a tailored resume you can download as a PDF, and a short cover letter you can edit before you use it.</p>
            </article>
            <article className="np-card">
              <h3>Form filling you review</h3>
              <p>On Greenhouse, Lever and Ashby, and on the visible step of Workday, it can fill contact details and attach your resume. A review banner shows how many fields were filled and lists anything still waiting for you.</p>
            </article>
          </div>
        </section>

        <section aria-labelledby="how-heading">
          <h2 className="np-h2" id="how-heading">How it works</h2>
          <Steps items={STEPS} />
        </section>

        <section aria-labelledby="controls-heading">
          <h2 className="np-h2" id="controls-heading">You stay in control</h2>
          <p className="np-sub aa-lead">
            The Chrome Web Store listing is{" "}
            <a className="np-lnk" href={STORE_URL} target="_blank" rel="noopener noreferrer" data-cws-location="apply_assistant_control_link">eCareer Design Apply Assistant</a>
            , version 1.0.0.
          </p>
          <div className="aa-split">
            <div>
              <ul className="np-list">
                <li>Nothing is submitted on its own. The review banner states how many fields were filled, and the form is sent only after you tick &ldquo;I reviewed every field and attachment on this page&rdquo; and click Approve &amp; submit.</li>
                <li>It never answers legal, work-authorization, demographic, salary, or consent questions. Those are left for you.</li>
                <li>It never creates accounts, types passwords, or solves CAPTCHAs.</li>
                <li>It never ticks a required checkbox or radio button for you.</li>
                <li>Drafts are written from your saved resume. When a posting asks for something the resume does not show, that item is listed as a gap.</li>
                <li>Each site needs your permission before the extension reads or fills it.</li>
                <li>You can disconnect any browser from your Dashboard.</li>
              </ul>
              <p className="aa-privacy">
                Your resume and the job text are processed on eCareer Design&rsquo;s servers and sent to Anthropic&rsquo;s AI service to produce scores and drafts. A job search receives a job title and location, not your resume or contact details. We don&rsquo;t sell this information or use it for advertising.{" "}
                <a className="np-lnk" href="/privacy">Read the privacy notice</a>.
              </p>
            </div>
            <ReviewBanner />
          </div>
        </section>

        <div className="np-note aa-honest" role="note">
          <b>Before you install</b>
          <p>
            Requires a Premium account or a 30-day pass, and a resume saved in your account. Auto-fill is built for Greenhouse, Lever, Ashby, and the visible step of Workday. Where a site cannot be filled, you download the tailored resume and use the cover letter yourself. Job searches and prepared applications each have a daily limit.
          </p>
        </div>
      </Page>

      <CtaBand eyebrow="Next step" title="Start with a free resume check." img="/landing/skyline.jpg">
        <Actions onDark location="apply_assistant_footer" />
      </CtaBand>
    </PublicShell>
  );
}

const PAGE_CSS = `
.aa-benefits { margin-top: 22px; }
.aa-benefits h3 { font-size: 22px; margin: 0 0 8px; }
.aa-benefits p:last-child { color: var(--np-muted); font-size: 15px; line-height: 1.6; }
.aa-lead { margin-top: 8px; }
.aa-split { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(260px, 0.8fr); gap: 28px; align-items: start; margin-top: 22px; }
.aa-privacy { margin-top: 18px; color: var(--np-muted); font-size: 15px; line-height: 1.65; }
.aa-honest { margin-top: 36px; }
.aa-honest p { line-height: 1.6; }
.aa-figure { margin: 0; }
.aa-banner { width: 100%; max-width: 340px; background: #fff; color: #14213d; border: 1px solid #d9dee8; border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.12); overflow: hidden; font-size: 14px; line-height: 1.45; }
.aa-flag { background: #16283D; color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; padding: 7px 14px; }
.aa-hd { background: #f27a1a; color: #fff; padding: 10px 14px; font-weight: 700; }
.aa-bd { padding: 12px 14px; }
.aa-bd p { margin: 0; }
.aa-warn { background: #fff4e5; border: 1px solid #f5c37a; border-radius: 8px; padding: 8px 10px; margin-top: 8px; }
.aa-warn ul { margin: 6px 0 0 18px; padding: 0; }
.aa-bd label { display: flex; gap: 8px; margin-top: 10px; align-items: flex-start; }
.aa-box { width: 14px; height: 14px; border: 1.5px solid #14213d; border-radius: 3px; flex: none; margin-top: 2px; }
.aa-row { display: flex; gap: 8px; padding: 0 14px 14px; }
.aa-no, .aa-go { flex: 1; text-align: center; border-radius: 8px; padding: 9px 10px; font-weight: 600; }
.aa-no { background: #eef1f6; color: #14213d; }
.aa-go { background: #1e5ac8; color: #fff; opacity: 0.45; }
.aa-figure figcaption { margin-top: 10px; font-size: 13px; color: var(--np-muted); max-width: 340px; }
#how-heading, #controls-heading { margin-top: 64px; }
@media (max-width: 800px) {
  .aa-split { grid-template-columns: 1fr; }
  .aa-banner, .aa-figure figcaption { max-width: 420px; }
}
@media (max-width: 640px) {
  .aa-actions .np-btn { width: 100%; }
  #how-heading, #controls-heading { margin-top: 48px; }
}
`;
