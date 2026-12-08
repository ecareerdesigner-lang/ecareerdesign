"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasDetails, importPrompt, readHandoff, toDraft, writeHandoff } from "../lib/scanHandoff";

// Fills the resume builder from a scanned resume. status: idle | reading | filled | conflict | error
export function useScanImport({
  profileLoadTick, contactInfo, workExperience, education, additionalContext,
  setContactInfo, setWorkExperience, setEducation, setAdditionalContext,
  callClaude, parseJson, newId, trackEvent,
}) {
  const [status, setStatus] = useState("idle");
  const [draft, setDraft] = useState(null);
  const busy = useRef(false);
  const seenTick = useRef(0);

  const apply = useCallback((d) => {
    setContactInfo(d.contactInfo);
    setWorkExperience(d.workExperience);
    setEducation(d.education);
    setAdditionalContext((a) => ({ ...a, certifications: d.certifications }));
    setStatus("filled");
  }, [setContactInfo, setWorkExperience, setEducation, setAdditionalContext]);

  const begin = useCallback(async () => {
    const handoff = readHandoff();
    if (!handoff || busy.current) return;
    if (handoff.draft) { setDraft(handoff.draft); return; }
    busy.current = true;
    setStatus("reading");
    try {
      // public_tool: works before sign-up and does not use a free generation.
      const text = await callClaude(importPrompt(handoff.resumeText), 6000, "public_tool");
      const next = toDraft(parseJson(text), newId);
      if (!hasDetails(next)) throw new Error("nothing found in resume");
      writeHandoff({ ...handoff, draft: next });
      setDraft(next);
      trackEvent("resume_imported", { jobs: next.workExperience.length });
    } catch (e) {
      console.error("resume import failed:", e);
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [callClaude, parseJson, newId, trackEvent]);

  // Keep the stored copy current with the person's edits, so signing up does not undo them.
  // Must stay above the effect below: it skips the render in which a profile was (re)loaded.
  useEffect(() => {
    if (status !== "filled" || seenTick.current !== profileLoadTick) return;
    const handoff = readHandoff();
    if (!handoff || !hasDetails({ contactInfo, workExperience, education })) return;
    writeHandoff({
      ...handoff,
      draft: { contactInfo, workExperience, education, certifications: additionalContext.certifications },
    });
  }, [status, profileLoadTick, contactInfo, workExperience, education, additionalContext]);

  // Runs when the import finishes and after each profile load (signing up reloads, and clears, the form).
  useEffect(() => {
    seenTick.current = profileLoadTick;
    if (!profileLoadTick) return;
    const stored = readHandoff()?.draft;
    if (!stored) return;
    if (hasDetails({ contactInfo, workExperience, education })) setStatus("conflict");
    else apply(stored);
    // Form values are read, not watched: deleting entries must not bring them back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, profileLoadTick]);

  const replace = () => { const stored = readHandoff()?.draft; if (stored) apply(stored); };

  return { status, begin, replace, reset: () => { setStatus("idle"); setDraft(null); } };
}
