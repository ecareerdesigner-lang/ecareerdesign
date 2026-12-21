import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Fraunces, Inter, IBM_Plex_Mono } from "next/font/google";
import Script from "next/script";
import HeyCatchInit from "../components/HeyCatchInit";
import AnalyticsBoot from "../components/AnalyticsBoot";
import { FIRST_TOUCH_BOOT_SCRIPT } from "../lib/firstTouch";

// Binds the site to the company as one entity. sameAs lists only profiles the
// company owns (the same ones linked in the site footer).
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "eCareer Design",
  url: "https://www.ecareerdesign.net",
  logo: "https://www.ecareerdesign.net/logo.png",
  sameAs: [
    "https://www.linkedin.com/in/ecareer-design-874062420/",
    "https://www.youtube.com/@eCareerdesign",
    "https://www.facebook.com/profile.php?id=61591358744526",
    "https://www.instagram.com/ecareerdesign/",
    "https://www.tiktok.com/@ecareerdesign.net",
  ],
};

// Self-hosted via Next.js instead of a runtime @import: these get included
// directly in the initial HTML response, so there's no separate network
// round-trip and no text reflow once a late-loading stylesheet arrives —
// that reflow was the main driver of a poor Cumulative Layout Shift score.
const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});
const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://www.ecareerdesign.net"),
  title: "eCareer Design: AI Resume, Cover Letter & Interview Prep",
  description: "Build a tailored resume, cover letter and interview answers with AI, whether you're switching fields or applying for federal jobs. Try eCareer Design free.",
  openGraph: {
    title: "eCareer Design",
    description: "Tailored resumes, cover letters, and mock interviews, all built from the exact job you're applying for, using one background you enter just once.",
    siteName: "eCareer Design",
    type: "website",
    // No `url` here: it would be inherited by every page that doesn't set its
    // own openGraph block, telling social platforms every page is the homepage.
  },
  twitter: {
    card: "summary_large_image",
    title: "eCareer Design",
    description: "Tailored resumes, cover letters, and mock interviews, all built from the exact job you're applying for, using one background you enter just once.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${fraunces.className} ${inter.className} ${ibmPlexMono.className}`}
        style={{ margin: 0, background: "#EEF0EC" }}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c") }}
        />
        {children}
        <AnalyticsBoot />
        <HeyCatchInit />
        <Analytics />
        <SpeedInsights />
        <Script id="first-touch-capture" strategy="beforeInteractive">
          {FIRST_TOUCH_BOOT_SCRIPT}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-PST16FSVMK"
          strategy="beforeInteractive"
        />
        <Script id="ga4-init" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-PST16FSVMK');
          `}
        </Script>
        <Script id="error-capture-init" strategy="afterInteractive">
          {`
            // Known third-party noise, not our own bugs: gtag.js's internal
            // beacon transport calls response.body.getReader() and throws
            // when a blocked/bodyless response comes back (ad blockers,
            // bots, headless crawlers) -- happens inside Google's minified
            // code, not ours, so there's nothing in this repo to fix.
            function isIgnorableError(message) {
              return /reading 'getReader'/.test(message || '');
            }
            function reportClientError(message, stack, feature) {
              if (isIgnorableError(message)) return;
              try {
                fetch('/api/log-error', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ message: message, stack: stack, feature: feature || 'uncaught' }),
                  keepalive: true,
                });
              } catch (e) {}
            }
            window.addEventListener('error', function(event) {
              reportClientError(event.message, event.error && event.error.stack, 'window-error');
            });
            window.addEventListener('unhandledrejection', function(event) {
              var reason = event.reason;
              var message = reason && reason.message ? reason.message : String(reason);
              var stack = reason && reason.stack ? reason.stack : null;
              reportClientError(message, stack, 'unhandled-rejection');
            });
          `}
        </Script>
      </body>
    </html>
  );
}
