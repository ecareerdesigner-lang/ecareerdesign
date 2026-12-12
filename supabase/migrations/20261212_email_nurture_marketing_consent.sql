-- MANUAL APPROVAL REQUIRED. Do not run this automatically.
--
-- This pull request does not apply this file. A person has to review it and
-- run it in the Supabase SQL editor (or another approved migration process)
-- before the nurture cron can send again.
--
-- Until these columns exist, the cron query fails closed and sends no
-- day-2 or day-5 email.
--
-- Existing rows receive marketing_consent = false, so people already saved
-- from the free tools are left out of future follow-up unless they later
-- check the opt-in box. The app then upserts that row (email is unique)
-- and sets marketing_consent, consent_at, and consent_text.

alter table public.email_nurture_leads
  add column if not exists marketing_consent boolean not null default false,
  add column if not exists consent_at timestamptz,
  add column if not exists consent_text text;

alter table public.email_nurture_leads
  drop constraint if exists email_nurture_leads_consent_at_required;

alter table public.email_nurture_leads
  add constraint email_nurture_leads_consent_at_required
  check (marketing_consent = false or consent_at is not null);
