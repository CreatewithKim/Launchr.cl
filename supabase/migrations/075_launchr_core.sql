-- Migration 075: Launchr Core Schema
-- Adds tables for Lead Discovery, Offers, Outreach Campaigns, and Consent Tracking.

-- 1. LEAD DISCOVERY SEARCHES
CREATE TABLE IF NOT EXISTS public.lead_discovery_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  niche TEXT NOT NULL,
  keywords TEXT,
  location TEXT NOT NULL,
  filters JSONB DEFAULT '{}'::jsonb,
  source TEXT NOT NULL DEFAULT 'web_search',
  results_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. LEAD SOURCES (provenance for contacts)
CREATE TABLE IF NOT EXISTS public.lead_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  search_id UUID REFERENCES public.lead_discovery_searches(id) ON DELETE SET NULL,
  source_name TEXT NOT NULL,
  source_url TEXT,
  raw_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. CONSENT RECORDS
CREATE TABLE IF NOT EXISTS public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  status TEXT NOT NULL CHECK (status IN ('pending', 'opted_in', 'opted_out', 'revoked')),
  source TEXT NOT NULL,
  granted_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. OFFERS
CREATE TABLE IF NOT EXISTS public.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  offer_type TEXT NOT NULL DEFAULT 'discount',
  promotional_message TEXT NOT NULL,
  terms_and_conditions TEXT,
  start_date DATE,
  expiry_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. OUTREACH CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.outreach_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  broadcast_id UUID REFERENCES public.broadcasts(id) ON DELETE SET NULL,
  offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  objective TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'active', 'paused', 'completed', 'archived')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. CAMPAIGN CONTACTS
CREATE TABLE IF NOT EXISTS public.campaign_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.outreach_campaigns(id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'read', 'failed', 'replied')),
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(campaign_id, contact_id)
);

-- ENABLE ROW LEVEL SECURITY
ALTER TABLE public.lead_discovery_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outreach_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_contacts ENABLE ROW LEVEL SECURITY;

-- POLICIES: lead_discovery_searches
CREATE POLICY lead_discovery_searches_select ON public.lead_discovery_searches
  FOR SELECT USING (is_account_member(account_id));
CREATE POLICY lead_discovery_searches_insert ON public.lead_discovery_searches
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY lead_discovery_searches_delete ON public.lead_discovery_searches
  FOR DELETE USING (is_account_member(account_id, 'admin'));

-- POLICIES: lead_sources
CREATE POLICY lead_sources_select ON public.lead_sources
  FOR SELECT USING (is_account_member(account_id));
CREATE POLICY lead_sources_insert ON public.lead_sources
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY lead_sources_delete ON public.lead_sources
  FOR DELETE USING (is_account_member(account_id, 'admin'));

-- POLICIES: consent_records
CREATE POLICY consent_records_select ON public.consent_records
  FOR SELECT USING (is_account_member(account_id));
CREATE POLICY consent_records_insert ON public.consent_records
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY consent_records_update ON public.consent_records
  FOR UPDATE USING (is_account_member(account_id, 'agent'));
CREATE POLICY consent_records_delete ON public.consent_records
  FOR DELETE USING (is_account_member(account_id, 'admin'));

-- POLICIES: offers
CREATE POLICY offers_select ON public.offers
  FOR SELECT USING (is_account_member(account_id));
CREATE POLICY offers_insert ON public.offers
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY offers_update ON public.offers
  FOR UPDATE USING (is_account_member(account_id, 'agent'));
CREATE POLICY offers_delete ON public.offers
  FOR DELETE USING (is_account_member(account_id, 'admin'));

-- POLICIES: outreach_campaigns
CREATE POLICY outreach_campaigns_select ON public.outreach_campaigns
  FOR SELECT USING (is_account_member(account_id));
CREATE POLICY outreach_campaigns_insert ON public.outreach_campaigns
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY outreach_campaigns_update ON public.outreach_campaigns
  FOR UPDATE USING (is_account_member(account_id, 'agent'));
CREATE POLICY outreach_campaigns_delete ON public.outreach_campaigns
  FOR DELETE USING (is_account_member(account_id, 'admin'));

-- POLICIES: campaign_contacts
CREATE POLICY campaign_contacts_select ON public.campaign_contacts
  FOR SELECT USING (is_account_member(account_id));
CREATE POLICY campaign_contacts_insert ON public.campaign_contacts
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY campaign_contacts_update ON public.campaign_contacts
  FOR UPDATE USING (is_account_member(account_id, 'agent'));
CREATE POLICY campaign_contacts_delete ON public.campaign_contacts
  FOR DELETE USING (is_account_member(account_id, 'admin'));
