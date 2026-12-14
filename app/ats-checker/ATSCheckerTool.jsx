"use client";

import { useRef, useState } from "react";
import { startHandoff } from "../../lib/scanHandoff";
import { readResumeFile } from "../../lib/readResumeFile";
import { usePublicRedesign } from "../../components/public/usePublicRedesign";
import MarketingOptInField from "../../components/public/MarketingOptInField";
import NewATSCheckerView from "./NewATSCheckerView";
import { trackEvent } from "../../lib/analytics";

const TOKENS = {
  ink: "#16283D",
  inkSoft: "#3C5069",
  paper: "#EEF0EC",
  surface: "#FFFFFF",
  line: "#D7DBD6",
  accent: "#F2660A",
  accentSoft: "#FDE3CC",
  red: "#C1440E",
  shadow: "0 1px 2px rgba(16,24,40,0.04), 0 4px 14px rgba(16,24,40,0.07)",
};

const styles = {
  page: { maxWidth: 880, margin: "0 auto", padding: "3rem 1.5rem 5rem", fontFamily: "'Inter', Arial, sans-serif", color: TOKENS.ink, lineHeight: 1.6 },
  back: { fontSize: 14, fontFamily: "'Inter', Arial, sans-serif", color: TOKENS.accent, textDecoration: "none" },
  eyebrow: { fontSize: 12.5, fontWeight: 700, letterSpacing: 0.6, color: TOKENS.accent, textTransform: "uppercase", margin: "28px 0 10px" },
  h1: { fontFamily: "'Fraunces', Georgia, serif", fontSize: 38, fontWeight: 600, lineHeight: 1.18, margin: "0 0 16px", color: TOKENS.ink },
  sub: { fontSize: 18, color: TOKENS.inkSoft, maxWidth: 660, margin: "0 0 28px" },
  trustLine: { fontSize: 14, fontWeight: 700, color: TOKENS.ink, margin: "0 0 40px", display: "inline-block", background: TOKENS.accentSoft, padding: "8px 14px", borderRadius: 999 },
  card: { background: TOKENS.surface, border: `1px solid ${TOKENS.line}`, borderRadius: 18, padding: "2rem", boxShadow: TOKENS.shadow, marginBottom: 32 },
  uploadBox: { border: `2px dashed ${TOKENS.line}`, borderRadius: 14, padding: "2.5rem 1.5rem", textAlign: "center", background: TOKENS.paper },
  uploadLabel: { cursor: "pointer", display: "block" },
  uploadText: { fontSize: 15.5, fontWeight: 600, color: TOKENS.ink, margin: "10px 0 4px" },
  uploadSubtext: { fontSize: 13, color: TOKENS.inkSoft, margin: 0 },
  button: {
    display: "inline-block", background: TOKENS.accent, color: "#fff", fontFamily: "'Inter', Arial, sans-serif",
    fontSize: 15, fontWeight: 600, padding: "13px 26px", borderRadius: 10, textDecoration: "none", border: "none", cursor: "pointer", marginTop: 18,
  },
  buttonDisabled: { opacity: 0.5, cursor: "not-allowed" },
  errorText: { color: TOKENS.red, fontSize: 13.5, marginTop: 12 },
  scoreHero: { textAlign: "center", padding: "1rem 0 2rem" },
  scoreNum: { fontFamily: "'Fraunces', Georgia, serif", fontSize: 64, fontWeight: 700, color: TOKENS.ink, margin: 0 },
  scoreOf: { fontSize: 22, color: TOKENS.inkSoft },
  scoreLabel: { fontSize: 13, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: TOKENS.accent, margin: "0 0 6px" },
  gateBox: { background: TOKENS.accentSoft, border: `1px solid ${TOKENS.accent}`, borderRadius: 14, padding: "1.5rem", textAlign: "center" },
  gateText: { fontSize: 15, color: TOKENS.ink, margin: "0 0 14px", fontWeight: 600 },
  emailRow: { display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  emailInput: { flex: "1 1 260px", maxWidth: 340, padding: "12px 14px", borderRadius: 10, border: `1px solid ${TOKENS.line}`, fontSize: 15, fontFamily: "'Inter', Arial, sans-serif" },
  metricsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 16, margin: "24px 0" },
  metricCard: { background: TOKENS.paper, borderRadius: 12, padding: "1.25rem", textAlign: "center" },
  metricNum: { fontSize: 26, fontWeight: 700, color: TOKENS.ink, margin: "0 0 2px" },
  metricLabel: { fontSize: 12.5, color: TOKENS.inkSoft, margin: 0 },
  h2: { fontFamily: "'Fraunces', Georgia, serif", fontSize: 20, margin: "28px 0 12px", color: TOKENS.ink },
  list: { fontSize: 15, color: TOKENS.inkSoft, lineHeight: 1.7, paddingLeft: 20, margin: 0 },
  readiness: { fontSize: 15, color: TOKENS.inkSoft, lineHeight: 1.6, margin: 0 },
  ctaCard: { background: TOKENS.ink, borderRadius: 20, padding: "2.5rem", margin: "40px 0 0", textAlign: "left" },
  ctaEyebrow: { fontSize: 12.5, fontWeight: 700, letterSpacing: 0.6, color: TOKENS.accentSoft, textTransform: "uppercase", margin: "0 0 10px" },
  ctaHeading: { fontFamily: "'Fraunces', Georgia, serif", fontSize: 24, color: "#fff", margin: "0 0 20px", lineHeight: 1.25 },
  ctaButton: { display: "inline-block", background: "#fff", color: TOKENS.accent, fontWeight: 700, fontSize: 15, padding: "13px 26px", borderRadius: 10, textDecoration: "none" },
};

function resumeScorePrompt(resumeText) {
  return `You are an expert resume reviewer and ATS (Applicant Tracking System) specialist. Analyze this resume and score it honestly and specifically — do not inflate scores to be encouraging.

Resume text:
${resumeText}

Output STRICT, VALID JSON in exactly this shape:
{
  "overallScore": <integer 0-100>,
  "atsScore": <integer 0-100, how well this would parse and rank in an Applicant Tracking System>,
  "keywordScore": <integer 0-100, presence of strong, relevant, industry-standard keywords and skills>,
  "formattingScore": <integer 0-100, structure, consistency, scannability>,
"weakBulletPoints": ["up to 5 specific bullet points from the resume that are vague, passive, or lack measurable impact, PARAPHRASED in your own words rather than quoted verbatim, to avoid introducing special characters"],
  "missingSkills": ["up to 6 skills or qualifications commonly expected for this type of role that are absent from the resume"],
  "employerReadiness": "2-3 sentence honest assessment of how ready this resume is to be sent to employers today, and the single biggest thing to fix first"
}
Every string value must be valid JSON: escape any internal double quotes as \\", and do not include literal line breaks inside any string value. Return ONLY the JSON object, no markdown fences, no commentary.`;
}

async function callClaude(prompt, maxTokens = 1200) {
  const response = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, maxTokens, action: "public_tool" }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error || "Generation failed");
  const text = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  return text;
}

// Claude occasionally leaves a stray unescaped quote or literal newline inside a
// string value, which breaks a bare JSON.parse. Try a clean parse first, then
// repair near-valid JSON (same approach the main app uses for resume scoring).
async function parseModelJson(raw) {
  const cleaned = String(raw || "").replace(/```json|```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch (directParseErr) {
    const { jsonrepair } = await import("jsonrepair");
    return JSON.parse(jsonrepair(cleaned));
  }
}

async function callClaudeForJson(prompt, maxTokens = 1200, attempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await parseModelJson(await callClaude(prompt, maxTokens));
    } catch (err) {
      lastErr = err;
      console.warn(`Analysis attempt ${attempt} failed:`, err);
    }
  }
  console.error("All analysis attempts failed:", lastErr);
  throw new Error("We couldn't analyze this resume just now. Please try again in a moment.");
}

export default function ATSCheckerTool() {
  const newLook = usePublicRedesign();
  const scannedText = useRef("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [email, setEmail] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailError, setEmailError] = useState("");

  async function runCheck() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    setUnlocked(false);
    setMarketingOptIn(false);
    trackEvent("assessment_started", { tool: "ats_checker" });
    try {
      const resumeText = await readResumeFile(file);
      scannedText.current = resumeText;
      const parsed = await callClaudeForJson(resumeScorePrompt(resumeText), 1200);
      setResult(parsed);
      trackEvent("assessment_completed", { tool: "ats_checker", overall_score: parsed.overallScore });
    } catch (e) {
      setError(e.message || "Something went wrong analyzing your resume.");
    } finally {
      setLoading(false);
    }
  }

  async function unlockResults(e) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError("");
    setEmailSending(true);
    setUnlocked(true);
        trackEvent("email_captured", { tool: "ats_checker" });
    try {
      await fetch("/api/send-resume-score-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          marketingOptIn,
          overallScore: result.overallScore,
          atsScore: result.atsScore,
          keywordScore: result.keywordScore,
          formattingScore: result.formattingScore,
          weakBulletPoints: result.weakBulletPoints,
          missingSkills: result.missingSkills,
          employerReadiness: result.employerReadiness,
        }),
      });
    } catch (e) {
      console.error("send-resume-score-email failed:", e);
    } finally {
      setEmailSending(false);
    }
  }

  function startOver() {
    setFile(null);
    setResult(null);
    setUnlocked(false);
    setError("");
    setMarketingOptIn(false);
  }

  function trackFixClick() {
    startHandoff(scannedText.current);
    trackEvent("fix_clicked", { tool: "ats_checker", overall_score: result?.overallScore });
  }

  if (newLook) {
    return (
      <NewATSCheckerView
        file={file} setFile={setFile} loading={loading} error={error} result={result}
        email={email} setEmail={setEmail} marketingOptIn={marketingOptIn} setMarketingOptIn={setMarketingOptIn} unlocked={unlocked}
        emailSending={emailSending} emailError={emailError}
        runCheck={runCheck} unlockResults={unlockResults} startOver={startOver}
        trackFixClick={trackFixClick}
      />
    );
  }

  return (
    <div style={styles.page}>
      <a href="/" style={styles.back}>&larr; Back to eCareer Design</a>

      <p style={styles.eyebrow}>Free ATS Score Checker</p>
      <h1 style={styles.h1}>Check Your Resume's ATS Score Free in 30 Seconds</h1>
      <p style={styles.sub}>
        ATS = Applicant Tracking System, the software most employers use to screen resumes before a person reads them.
        Calculate your resume's ATS score instantly — upload your resume to get an Overall Score, ATS Score,
        Keyword Score, and Formatting Score, plus the specific bullet points and missing skills holding you back.
      </p>
      <p style={styles.trustLine}>No account required &middot; Your resume isn&rsquo;t stored &middot; Results in about 30 seconds</p>

      <div style={styles.card}>
        {!result && (
          <div style={styles.uploadBox}>
            <input
              type="file"
              id="atsFileInput"
              accept=".pdf,.doc,.docx"
              style={{ display: "none" }}
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <label htmlFor="atsFileInput" style={styles.uploadLabel}>
              <p style={styles.uploadText}>{file ? file.name : "Click to upload your resume"}</p>
              <p style={styles.uploadSubtext}>PDF or Word (.docx)</p>
            </label>
            <button
              onClick={runCheck}
              disabled={!file || loading}
              style={{ ...styles.button, ...((!file || loading) ? styles.buttonDisabled : {}) }}
            >
              {loading ? "Analyzing your resume..." : "Check My Resume Score"}
            </button>
            {error && <p style={styles.errorText}>{error}</p>}
          </div>
        )}

        {result && (
          <div>
            <div style={styles.scoreHero}>
              <p style={styles.scoreLabel}>Overall Score</p>
              <p style={styles.scoreNum}>{result.overallScore}<span style={styles.scoreOf}>/100</span></p>
              <a href="/?tool=resume" onClick={trackFixClick} style={styles.button}>Fix these free &rarr;</a>
            </div>

            <div style={styles.metricsGrid}>
              <div style={styles.metricCard}>
                <p style={styles.metricNum}>{result.atsScore}</p>
                <p style={styles.metricLabel}>ATS Score</p>
              </div>
              <div style={styles.metricCard}>
                <p style={styles.metricNum}>{result.keywordScore}</p>
                <p style={styles.metricLabel}>Keyword Score</p>
              </div>
              <div style={styles.metricCard}>
                <p style={styles.metricNum}>{result.formattingScore}</p>
                <p style={styles.metricLabel}>Formatting Score</p>
              </div>
            </div>

            {(result.weakBulletPoints || []).length > 0 && (
              <>
                <h2 style={styles.h2}>Weak Bullet Points</h2>
                <ul style={styles.list}>
                  {result.weakBulletPoints.map((b, i) => <li key={i}>{b}</li>)}
                </ul>
              </>
            )}

            {(result.missingSkills || []).length > 0 && (
              <>
                <h2 style={styles.h2}>Missing Skills</h2>
                <ul style={styles.list}>
                  {result.missingSkills.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </>
            )}

            <h2 style={styles.h2}>Employer Readiness</h2>
            <p style={styles.readiness}>{result.employerReadiness}</p>

            {!unlocked ? (
              <div style={styles.gateBox}>
                <p style={styles.gateText}>Want a copy of this report for later? We'll email it to you.</p>
                <form onSubmit={unlockResults}>
                  <div style={styles.emailRow}>
                    <input
                      type="email"
                      placeholder="you@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={styles.emailInput}
                      required
                    />
                    <button type="submit" style={styles.button}>Email Me This Report</button>
                  </div>
                  <MarketingOptInField
                    id="ats-marketing-opt-in-legacy"
                    checked={marketingOptIn}
                    onChange={setMarketingOptIn}
                  />
                </form>
                {emailError && <p style={styles.errorText}>{emailError}</p>}
              </div>
            ) : (
              <div style={styles.gateBox}>
                <p style={styles.gateText}>
                  {emailSending ? `Sending your report to ${email}...` : `Sent! Check ${email} for your full report.`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <h2 style={styles.h2}>Frequently Asked Questions</h2>
      <div style={styles.faqItem}>
        <p style={styles.faqQ}>What is an ATS score?</p>
        <p style={styles.faqA}>An ATS score is a number that reflects how well your resume matches a job description and how cleanly it can be read by Applicant Tracking System software. This free ATS score checker calculates it instantly from your resume.</p>
      </div>
      <div style={styles.faqItem}>
        <p style={styles.faqQ}>How do I calculate my ATS score?</p>
        <p style={styles.faqA}>Upload your resume above and click "Check My Resume Score." The tool analyzes your formatting, keywords, and structure and gives you an Overall Score, ATS Score, Keyword Score, and Formatting Score in about 30 seconds.</p>
      </div>
      <div style={styles.faqItem}>
        <p style={styles.faqQ}>Is an ATS score checker the same as an ATS tracker?</p>
        <p style={styles.faqA}>They're related but not identical. An ATS tracker generally refers to the software employers use to manage applications. An ATS score checker, like this one, checks your resume against that kind of system before you apply, so you can fix issues in advance.</p>
      </div>
      <div style={styles.faqItem}>
        <p style={styles.faqQ}>Why did I get a low ATS score if I'm qualified for the job?</p>
        <p style={styles.faqA}>A low score usually means formatting or keyword issues, not a lack of qualifications. Tables, text boxes, and non-standard section headings can confuse ATS parsing, and missing the exact terms from a job posting can lower your keyword score even when your real experience is a strong fit.</p>
      </div>
      <div style={styles.faqItem}>
        <p style={styles.faqQ}>Is this ATS score checker really free?</p>
        <p style={styles.faqA}>Yes. Checking your resume's ATS score is free and doesn't require an account.</p>
      </div>

      <div style={styles.ctaCard}>
        <p style={styles.ctaEyebrow}>Want Us To Fix These For You?</p>
        <h2 style={styles.ctaHeading}>eCareer Design tailors your resume to any job posting, free to start.</h2>
        <a href="/" style={styles.ctaButton}>Explore eCareer Design &rarr;</a>
      </div>
    </div>
  );
}
