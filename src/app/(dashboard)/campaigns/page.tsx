'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Offer, OutreachCampaign } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus,
  Loader2,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Send,
  Pause,
  Play,
  Eye,
  Settings,
  MessageSquare,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<OutreachCampaign[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 1: Campaign details
  const [campaignName, setCampaignName] = useState('');
  const [campaignDescription, setCampaignDescription] = useState('');
  const [campaignObjective, setCampaignObjective] = useState('');

  // Step 2: Audience
  const [audienceFilter, setAudienceFilter] = useState({
    industries: [] as string[],
    locations: [] as string[],
    tags: [] as string[],
    status: [] as string[],
    excludeContacted: false,
    excludeOptedOut: true,
  });

  // Step 3: Offer
  const [selectedOfferId, setSelectedOfferId] = useState<string>('');
  const [newOffer, setNewOffer] = useState(false);

  // Step 4: Message
  const [templateName, setTemplateName] = useState('hello_world');
  const [templateLanguage, setTemplateLanguage] = useState('en_US');
  const [messagePreview, setMessagePreview] = useState('');

  // Step 5: Review
  const [audienceCount, setAudienceCount] = useState(0);

  const supabase = createClient();

  async function fetchData() {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = {};
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;

      const [campRes, offerRes] = await Promise.all([
        fetch('/api/campaigns', { headers }),
        fetch('/api/offers', { headers }),
      ]);

      const [campData, offerData] = await Promise.all([campRes.json(), offerRes.json()]);

      if (!campRes.ok) throw new Error(campData.error || 'Failed to load campaigns');
      if (!offerRes.ok) throw new Error(offerData.error || 'Failed to load offers');

      setCampaigns(campData.campaigns || []);
      setOffers(offerData.offers || []);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  // Wizard handlers
  function nextStep() {
    if (wizardStep < 6) setWizardStep(wizardStep + 1);
  }

  function prevStep() {
    if (wizardStep > 1) setWizardStep(wizardStep - 1);
  }

  async function handleCreateDraft() {
    if (!campaignName.trim()) {
      toast.error('Campaign name is required.');
      return;
    }
    if (!selectedOfferId && !newOffer) {
      toast.error('Please select an offer or create a new one.');
      return;
    }

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          name: campaignName.trim(),
          description: campaignDescription.trim() || null,
          objective: campaignObjective.trim() || null,
          offer_id: selectedOfferId || null,
          template_name: templateName,
          template_language: templateLanguage,
          audience_filter: audienceFilter,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create campaign');

      toast.success('Campaign draft created!');
      setWizardOpen(false);
      resetWizard();
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to create campaign');
    } finally {
      setSaving(false);
    }
  }

  function resetWizard() {
    setWizardStep(1);
    setCampaignName('');
    setCampaignDescription('');
    setCampaignObjective('');
    setAudienceFilter({
      industries: [],
      locations: [],
      tags: [],
      status: [],
      excludeContacted: false,
      excludeOptedOut: true,
    });
    setSelectedOfferId('');
    setNewOffer(false);
    setTemplateName('hello_world');
    setTemplateLanguage('en_US');
    setMessagePreview('');
    setAudienceCount(0);
  }

  function getStatusBadge(status: string) {
    const styles: Record<string, string> = {
      draft: 'bg-slate-100 text-slate-700',
      ready: 'bg-blue-100 text-blue-700',
      active: 'bg-emerald-100 text-emerald-700',
      paused: 'bg-amber-100 text-amber-700',
      completed: 'bg-violet-100 text-violet-700',
      archived: 'bg-gray-100 text-gray-700',
    };
    return styles[status] || 'bg-slate-100 text-slate-700';
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
          <p className="text-sm text-muted-foreground">
            Organise and execute WhatsApp outreach campaigns.
          </p>
        </div>
        <Button onClick={() => setWizardOpen(true)}>
          <Plus className="size-4" />
          Create Campaign
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : campaigns.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Offer</TableHead>
                <TableHead>Audience</TableHead>
                <TableHead>Sent / Delivered / Read</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((campaign) => (
                <TableRow key={campaign.id}>
                  <TableCell className="font-medium">
                    <div>{campaign.name}</div>
                    {campaign.description && (
                      <div className="text-xs text-muted-foreground">{campaign.description}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    {campaign.offer ? (
                      <span className="font-medium">{campaign.offer.name}</span>
                    ) : (
                      <span className="text-muted-foreground text-sm">No offer linked</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {campaign.broadcast?.total_recipients ?? 0} contacts
                  </TableCell>
                  <TableCell className="text-sm font-mono">
                    {campaign.broadcast?.sent_count ?? 0} /{' '}
                    {campaign.broadcast?.delivered_count ?? 0} /{' '}
                    {campaign.broadcast?.read_count ?? 0}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        getStatusBadge(campaign.status)
                      }`}
                    >
                      {campaign.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {campaign.status === 'draft' && (
                        <Button variant="outline" size="sm" onClick={() => {
                          // Navigate to broadcast detail for sending
                          window.location.href = `/broadcasts/${campaign.broadcast_id}`;
                        }}>
                          <Settings className="size-4" />
                        </Button>
                      )}
                      {campaign.status === 'active' && (
                        <Button variant="outline" size="sm">
                          <Pause className="size-4" />
                        </Button>
                      )}
                      {campaign.status === 'paused' && (
                        <Button variant="outline" size="sm">
                          <Play className="size-4" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm">
                        <MessageSquare className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-12 text-center">
          <MessageSquare className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            No campaigns created yet. Click Create Campaign to start.
          </p>
        </div>
      )}

      {/* Campaign Creation Wizard */}
      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between mb-4">
              <DialogTitle>Create Campaign</DialogTitle>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {Array.from({ length: 6 }, (_, i) => i + 1).map((step) => (
                  <span
                    key={step}
                    className={`flex items-center gap-1 px-3 py-1 rounded-full ${
                      step === wizardStep
                        ? 'bg-primary text-primary-foreground font-medium'
                        : step < wizardStep
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {step === wizardStep ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      step
                    )}
                    <span className="hidden sm:inline">
                      {[
                        'Details',
                        'Audience',
                        'Offer',
                        'Message',
                        'Review',
                        'Execute',
                      ][step - 1]}
                    </span>
                    {step < 6 && <ChevronRight className="size-3.5" />}
                  </span>
                ))}
              </div>
            </div>
          </DialogHeader>

          {/* Step 1: Campaign Details */}
          {wizardStep === 1 && (
            <form
              onSubmit={(e) => { e.preventDefault(); nextStep(); }}
              className="space-y-4"
            >
              <DialogDescription>
                Define the basic details of your outreach campaign.
              </DialogDescription>
              <div className="grid gap-2">
                <Label htmlFor="cname">Campaign Name *</Label>
                <Input
                  id="cname"
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="e.g. Q1 Restaurant Promo"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cdesc">Description</Label>
                <Input
                  id="cdesc"
                  value={campaignDescription}
                  onChange={(e) => setCampaignDescription(e.target.value)}
                  placeholder="Internal description for your team"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cobj">Objective</Label>
                <Textarea
                  id="cobj"
                  value={campaignObjective}
                  onChange={(e) => setCampaignObjective(e.target.value)}
                  placeholder="What is the goal? e.g. Drive weekend bookings for new menu launch"
                  rows={2}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setWizardOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  Next <ChevronRight className="size-4 ml-1" />
                </Button>
              </DialogFooter>
            </form>
          )}

          {/* Step 2: Audience Selection */}
          {wizardStep === 2 && (
            <form
              onSubmit={(e) => { e.preventDefault(); nextStep(); }}
              className="space-y-4"
            >
              <DialogDescription>
                Select who will receive this campaign. Filters apply to your saved contacts.
              </DialogDescription>
              <div className="grid gap-2">
                <Label>Industry / Niche</Label>
                <div className="flex flex-wrap gap-2">
                  {['Hospitality', 'Retail', 'Healthcare', 'Real Estate', 'Technology', 'Education'].map(
                    (ind) => (
                      <label key={ind} className="flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm cursor-pointer hover:bg-muted/50">
                        <Checkbox
                          checked={audienceFilter.industries.includes(ind)}
                          onCheckedChange={(c) =>
                            setAudienceFilter((prev) => ({
                              ...prev,
                              industries: c
                                ? [...prev.industries, ind]
                                : prev.industries.filter((i) => i !== ind),
                            }))
                          }
                        />
                        {ind}
                      </label>
                    )
                  )}
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Location</Label>
                <Input placeholder="e.g. Nairobi, Kenya" />
              </div>
              <div className="grid gap-2">
                <Label>Tags (OR filter)</Label>
                <Input placeholder="Comma-separated tags" />
              </div>
              <div className="grid gap-2">
                <Label>Lead Status</Label>
                <div className="flex flex-col gap-1">
                  {['New', 'Contacted', 'Interested', 'Qualified', 'Not Interested', 'Converted'].map(
                    (s) => (
                      <div key={s} className="flex items-center gap-1">
                        <Checkbox
                          checked={audienceFilter.status.includes(s)}
                          onCheckedChange={(c) =>
                            setAudienceFilter((prev) => ({
                              ...prev,
                              status: c
                                ? [...prev.status, s]
                                : prev.status.filter((i) => i !== s),
                            }))
                          }
                        />
                        <span className="ml-1">{s}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 border-t pt-4">
                <Checkbox
                  checked={audienceFilter.excludeContacted}
                  onCheckedChange={(c) => setAudienceFilter((p) => ({ ...p, excludeContacted: c }))}
                />
                <Label>Exclude previously contacted</Label>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={audienceFilter.excludeOptedOut}
                  onCheckedChange={(c) => setAudienceFilter((p) => ({ ...p, excludeOptedOut: c }))}
                />
                <Label>Exclude opted-out contacts (recommended)</Label>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={prevStep}>
                  <ChevronLeft className="size-4 mr-1" />
                  Back
                </Button>
                <Button type="submit">
                  Next <ChevronRight className="size-4 ml-1" />
                </Button>
              </DialogFooter>
            </form>
          )}

          {/* Step 3: Offer Selection */}
          {wizardStep === 3 && (
            <form
              onSubmit={(e) => { e.preventDefault(); nextStep(); }}
              className="space-y-4"
            >
              <DialogDescription>
                Link an existing promotional offer or create a new one.
              </DialogDescription>
              <div className="grid gap-2">
                <Label htmlFor="offer-select">Select Offer</Label>
                <Select
                  value={selectedOfferId}
                  onValueChange={(v: unknown) => setSelectedOfferId(String(v ?? ''))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an offer..." />
                  </SelectTrigger>
                  <SelectContent>
                    {offers.filter(o => !o.is_archived).map((offer) => (
                      <SelectItem key={offer.id} value={offer.id}>
                        {offer.name} — {offer.offer_type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox checked={newOffer} onCheckedChange={setNewOffer} />
                <Label>Create a new offer instead</Label>
              </div>
              {newOffer && (
                <div className="space-y-3 border rounded-lg p-4 bg-muted/50">
                  <Label>New Offer Name</Label>
                  <Input placeholder="e.g. 20% Off Weekend" />
                  <Label>Promotional Message</Label>
                  <Textarea placeholder="Hi {{1}}, enjoy 20% off..." rows={2} />
                  <Button variant="outline" className="w-fit">Create & Select</Button>
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={prevStep}>
                  <ChevronLeft className="size-4 mr-1" />
                  Back
                </Button>
                <Button type="submit" disabled={!selectedOfferId && !newOffer}>
                  Next <ChevronRight className="size-4 ml-1" />
                </Button>
              </DialogFooter>
            </form>
          )}

          {/* Step 4: Message Creation */}
          {wizardStep === 4 && (
            <form
              onSubmit={(e) => { e.preventDefault(); nextStep(); }}
              className="space-y-4"
            >
              <DialogDescription>
                Choose a WhatsApp template and preview the message.
              </DialogDescription>
              <div className="grid gap-2">
                <Label>WhatsApp Template</Label>
                <Select
                  value={templateName}
                  onValueChange={(v: unknown) => setTemplateName(String(v ?? 'hello_world'))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select template..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hello_world">Hello World (Meta sample)</SelectItem>
                    <SelectItem value="promo_discount">Promo Discount</SelectItem>
                    <SelectItem value="new_product">New Product Launch</SelectItem>
                    <SelectItem value="appointment_reminder">Appointment Reminder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Language</Label>
                <Select
                  value={templateLanguage}
                  onValueChange={(v: unknown) => setTemplateLanguage(String(v ?? 'en_US'))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Language..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en_US">English (US)</SelectItem>
                    <SelectItem value="en_GB">English (UK)</SelectItem>
                    <SelectItem value="sw_KE">Swahili (Kenya)</SelectItem>
                    <SelectItem value="pt_BR">Portuguese (Brazil)</SelectItem>
                    <SelectItem value="es_ES">Spanish (Spain)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Message Preview</Label>
                <div className="p-4 rounded-lg border bg-muted/50 font-mono text-sm">
                  <strong>Template:</strong> {templateName}
                  <br />
                  <strong>Language:</strong> {templateLanguage}
                  <br />
                  <strong>Variables available:</strong> 1 = Business Name, 2 = Contact Name, 3 = Offer Details
                  <br />
                  <strong>Preview:</strong> Hi [Business Name], we have a special offer for you!
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={prevStep}>
                  <ChevronLeft className="size-4 mr-1" />
                  Back
                </Button>
                <Button type="submit">
                  Next <ChevronRight className="size-4 ml-1" />
                </Button>
              </DialogFooter>
            </form>
          )}

          {/* Step 5: Review */}
          {wizardStep === 5 && (
            <form
              onSubmit={(e) => { e.preventDefault(); nextStep(); }}
              className="space-y-4"
            >
              <DialogDescription>
                Review your campaign configuration before creating the draft.
              </DialogDescription>
              <div className="space-y-3 border rounded-lg p-4 bg-muted/50">
                <p className="font-medium">Campaign Details</p>
                <p className="text-sm text-muted-foreground">{campaignName}</p>
                <p className="text-sm text-muted-foreground">{campaignObjective || 'No objective set'}</p>
              </div>
              <div className="space-y-3 border rounded-lg p-4 bg-muted/50">
                <p className="font-medium">Audience</p>
                <p className="text-sm text-muted-foreground">
                  {audienceFilter.industries.length > 0
                    ? `Industries: ${audienceFilter.industries.join(', ')}`
                    : 'All industries'}
                </p>
                <p className="text-sm text-muted-foreground">
                  {audienceFilter.excludeOptedOut ? 'Excluding opted-out contacts' : 'Including all consent statuses'}
                </p>
                <p className="text-sm text-muted-foreground">
                  Estimated audience: {audienceCount} contacts (based on current filters)
                </p>
              </div>
              <div className="space-y-3 border rounded-lg p-4 bg-muted/50">
                <p className="font-medium">Offer</p>
                <p className="text-sm text-muted-foreground">
                  {offers.find(o => o.id === selectedOfferId)?.name || 'New offer to be created'}
                </p>
              </div>
              <div className="space-y-3 border rounded-lg p-4 bg-muted/50">
                <p className="font-medium">Message</p>
                <p className="text-sm text-muted-foreground">
                  Template: {templateName} ({templateLanguage})
                </p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={prevStep}>
                  <ChevronLeft className="size-4 mr-1" />
                  Back
                </Button>
                <Button type="submit">
                  Next <ChevronRight className="size-4 ml-1" />
                </Button>
              </DialogFooter>
            </form>
          )}

          {/* Step 6: Execute */}
          {wizardStep === 6 && (
            <div className="space-y-4">
              <DialogDescription>
                Your campaign draft is ready. Review and send via the Broadcasts module.
              </DialogDescription>
              <div className="space-y-3 border rounded-lg p-4 bg-emerald-50 border-emerald-200">
                <p className="font-medium text-emerald-800">
                  <CheckCircle2 className="size-4 inline-block mr-2" />
                  Campaign draft created successfully!
                </p>
                <p className="text-sm text-emerald-700">
                  The campaign is saved as a draft. To send it, open the Broadcasts module,
                  configure the final audience and template variables, then click Send.
                </p>
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <Button variant="outline" onClick={prevStep}>
                  <ChevronLeft className="size-4 mr-1" />
                  Back to Review
                </Button>
                <Button onClick={handleCreateDraft} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="size-4 animate-spin mr-1" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Send className="size-4 mr-1" />
                      Create Campaign Draft
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
