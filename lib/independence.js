// Approved independence wording. The page line sits under an intro. The footer
// line is the shorter sitewide sentence. Neither one is a link.

export const PAGE_DISCLAIMER =
  "Independent and unofficial: eCareer Design is not affiliated with, endorsed by, or connected to USAJOBS, OPM, or any government agency.";

export const FOOTER_DISCLAIMER =
  "eCareer Design is an independent company and is not affiliated with USAJOBS, OPM, or any government agency.";

// Federal-hiring pages that did not already carry this statement.
const PAGE_DISCLAIMER_SLUGS = new Set([
  "eligible-but-not-referred-federal-jobs",
  "example-usa-jobs-resume-annotated-federal-sample",
  "how-to-write-a-federal-resume-that-passes-hr-screening",
]);

// One paragraph directly after the article's opening paragraph.
export function insertPageDisclaimer(html, slug) {
  if (!PAGE_DISCLAIMER_SLUGS.has(slug)) return html;
  if (String(html).includes("not affiliated with, endorsed by, or connected to USAJOBS")) return html;
  const line = `<p>${PAGE_DISCLAIMER}</p>`;
  const end = html.indexOf("</p>");
  if (end === -1) return line + html;
  return html.slice(0, end + 4) + line + html.slice(end + 4);
}
