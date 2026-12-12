"use client";

import { MARKETING_CONSENT_TEXT, MARKETING_REPORT_NOTE } from "../../lib/marketingConsent.mjs";

const baseLabel = {
  display: "flex",
  alignItems: "flex-start",
  gap: 10,
  margin: "14px auto 0",
  maxWidth: 520,
  textAlign: "left",
  fontSize: 14,
  fontWeight: 500,
  lineHeight: 1.45,
  cursor: "pointer",
};

const baseNote = {
  fontSize: 13,
  lineHeight: 1.45,
  margin: "8px auto 0",
  maxWidth: 520,
  textAlign: "left",
  fontWeight: 400,
};

// Unchecked unless the parent passes checked={true}. The box is never required.
export default function MarketingOptInField({
  id,
  checked = false,
  onChange,
  labelClassName,
  noteClassName,
  labelStyle,
  noteStyle,
}) {
  const plain = !labelClassName;
  return (
    <>
      <label htmlFor={id} className={labelClassName} style={plain ? { ...baseLabel, ...labelStyle } : labelStyle}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-describedby={`${id}-note`}
          onChange={(event) => onChange(event.target.checked)}
          style={plain ? { marginTop: 3, width: 16, height: 16, flex: "0 0 auto" } : undefined}
        />
        <span>{MARKETING_CONSENT_TEXT}</span>
      </label>
      <p id={`${id}-note`} className={noteClassName} style={plain ? { ...baseNote, ...noteStyle } : noteStyle}>
        {MARKETING_REPORT_NOTE}
      </p>
    </>
  );
}
