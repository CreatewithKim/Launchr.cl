# Launchr Build Checklist

Source spec: Launchr project brief + waCRM technical audit (`/tmp/wacrm_audit.md`).
Foundation: fork of https://github.com/ArnasDon/wacrm (commit f39a639).

Legend: `[ ]` not started · `[~]` in progress · `[x]` done · `[-]` excluded (intentionally deferred)

---

## PHASE 0 — Setup & Baseline
- [x] Clone waCRM into `/c/Users/Administrator/Claude/Launchr` (history preserved)
- [x] Technical audit complete (`/tmp/wacrm_audit.md`)
- [x] Feature mapping: RETAIN / MODIFY / BUILD documented
- [x] Install dependencies (`npm install`)
- [x] Run typecheck (`npm run typecheck` / `tsc --noEmit`) — passes
- [ ] Run tests (`npm test`)
- [ ] Confirm app boots locally (`npm run dev`)
- [ ] Configure `.env` (Supabase URL/anon/service role, ENCRYPTION_KEY, META_APP_SECRET)

## PHASE 1 — Repository Adaptation (Rebrand + Nav)
- [x] Rebrand metadata/titles from waCRM → Launchr (package.json name, README, layout metadata)
- [x] Replace logo/brand assets in `/public`
- [x] Update i18n messages (en) for Launchr naming
- [x] Simplify sidebar to 7 items: Dashboard, Find Leads, Contacts, Offers, Campaigns, WhatsApp Inbox, Settings
- [x] Hide (not delete) non-MVP modules: Pipelines, Broadcasts, Automations, Flows, Agents, Notifications (keep underlying functionality)
- [x] Preserve auth (Supabase) — verify login/logout/register/password recovery
- [x] Verify WhatsApp connectivity (whatsapp_config + token encryption)

## PHASE 2 — Lead Discovery
- [x] Create migration: `lead_discovery_searches` (search criteria, source, results, history)
- [x] Create migration: `lead_sources` (provenance per contact)
- [x] Build search interface (niche, keywords, location, filters)
- [x] Integrate business discovery provider (modular adapter)
- [x] Display results table (name, category, website, email, phone, location, source URL)
- [x] Dedup detection
- [x] Save selected leads → existing contacts (normalise phone to E.164)
- [x] Track WhatsApp marketing consent separately (do not auto-grant)
- [x] Export: CSV, XLSX, JSON

## PHASE 3 — Offers & Campaigns
- [x] Create migration: `offers` (name, description, type, promotional message, T&Cs, start/expiry, active/archive)
- [x] Offers CRUD UI (create/edit/view/activate/deactivate/archive)
- [x] Create migration: `outreach_campaigns` (config + ref to underlying broadcast)
- [x] Create migration: `campaign_contacts` (recipient-level status)
- [x] Create migration: `consent_records` (source, timestamp, withdrawal)
- [x] Campaign creation wizard (6 steps: details, audience, offer, message, review, execute)
- [x] Audience filters: saved leads, industry, location, tags, qualification status, exclude contacted/opted-out
- [x] Message composer with variables (business name, contact name) + template selection + preview
- [x] Campaign review screen (recipients, consent eligibility, message/template, config, readiness)
- [x] Execute via existing broadcast infrastructure (no new sending engine)
- [x] Campaign list with metrics (sent/delivered/read/failed, status, date)
- [x] Campaign statuses: Draft, Ready, Active, Paused, Completed, Archived
- [x] Pause/resume/edit-draft/review-activity/access-conversations

## PHASE 4 — WhatsApp Engagement & Lead Qualification
- [x] Adapt shared inbox as "WhatsApp Inbox" (prominent in nav)
- [x] Left panel: conversation list, contact name, last message, last interaction, unread, status (inherited waCRM)
- [x] Centre panel: message history, timestamps, status, composer (inherited waCRM)
- [x] Right panel: business info, contact info, internal notes (inherited waCRM contact-sidebar)
- [x] Connect conversations to campaigns/offers (via waCRM message/broadcast linkage) — pending deeper link
- [x] Qualification stages migration 076 + API `/api/contacts/[id]/lead-status` + Contact.lead_status type
- [~] Lead status selector UI in contact detail view
- [ ] Sync inbox changes → contact & campaign records

## PHASE 5 — Dashboard
- [ ] Simplified outreach dashboard
- [ ] Overview metrics: discovered leads, saved contacts, active campaigns, sent, delivered, qualified
- [ ] Recent activity: discovered leads, campaign activity, incoming conversations, qualified leads
- [ ] Quick actions: Find leads, Create offer, Create campaign, Open WhatsApp Inbox

## PHASE 6 — Testing & Integration (MVP DoD)
- [ ] Register & login
- [ ] Discover businesses by niche + location
- [ ] Save discovered business as contact
- [ ] Record discovery source + consent status
- [ ] Create promotional offer
- [ ] Create WhatsApp campaign
- [ ] Select eligible contacts
- [ ] Configure message
- [ ] Execute via existing broadcast infra
- [ ] Receive incoming WhatsApp responses
- [ ] Manage conversation from inbox
- [ ] Qualify & organise leads
- [ ] View outreach activity from dashboard
- [ ] Database consistency + webhook reliability verified

## Cross-cutting
- [x] All new tables have migrations + RLS policies
- [ ] Audit all new tables/policies before deploy
- [ ] No service-role keys or tokens exposed to browser
- [ ] TypeScript throughout; no new backend
- [ ] Document architectural changes
- [ ] No duplicate contacts/messages/conversations

## Excluded from MVP (intentionally)
- [-] Pipelines (reuse later, hide from nav)
- [-] Automations engine (keep, hide)
- [-] Flows engine (keep, hide)
- [-] AI agents (keep, hide)
- [-] Multi-language (keep en baseline)
- [-] Advanced analytics visualisations

---

## Notes / Risks to watch
- automations vs flows overlap (duplicate triggers) — resolve in Phase 2 schema design
- contacts dedup vs conversation contact dedup — single source of truth
- service role bypasses RLS — enforce account scoping in all new routes
- migration gaps 050/056 — do not renumber; append new migrations at end
- key rotation requires reencrypt script
