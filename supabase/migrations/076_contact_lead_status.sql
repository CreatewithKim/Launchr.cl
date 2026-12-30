-- Migration 076: Add lead_status to contacts
-- Tracks WhatsApp outreach lead qualification stage per spec:
-- new, contacted, interested, qualified, not_interested, converted

ALTER TABLE public.contacts
  ADD COLUMN lead_status TEXT;

-- Constrain values to the six Launchr qualification stages
ALTER TABLE public.contacts
  ADD CONSTRAINT contacts_lead_status_check
  CHECK (lead_status IS NULL OR lead_status IN (
    'new', 'contacted', 'interested', 'qualified', 'not_interested', 'converted'
  ));

-- Index for lead-status-based filtering in campaigns and inbox
CREATE INDEX IF NOT EXISTS idx_contacts_lead_status
  ON public.contacts(lead_status);

-- Index to accelerate account-scoped lead status queries
CREATE INDEX IF NOT EXISTS idx_contacts_account_lead_status
  ON public.contacts(account_id, lead_status);

COMMENT ON COLUMN public.contacts.lead_status IS
  'Lead qualification stage: new, contacted, interested, qualified, not_interested, converted';
