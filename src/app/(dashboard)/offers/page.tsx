'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { Offer } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Tag, Calendar, Loader2, CheckCircle2, Archive } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function OffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [offerType, setOfferType] = useState('discount');
  const [promoMessage, setPromoMessage] = useState('');
  const [terms, setTerms] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const supabase = createClient();

  async function fetchOffers() {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/offers', {
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load offers');
      setOffers(data.offers || []);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOffers();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !promoMessage.trim()) {
      toast.error('Offer name and promotional message are required.');
      return;
    }

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          name,
          description,
          offer_type: offerType,
          promotional_message: promoMessage,
          terms_and_conditions: terms,
          start_date: startDate || null,
          expiry_date: expiryDate || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create offer');

      toast.success('Offer created successfully!');
      setModalOpen(false);
      resetForm();
      fetchOffers();
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Failed to create offer');
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(id: string) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`/api/offers/${id}`, {
        method: 'DELETE',
        headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to archive offer');
      toast.success('Offer archived');
      fetchOffers();
    } catch (err) {
      console.error(err);
      toast.error('Failed to archive offer');
    }
  }

  function resetForm() {
    setName('');
    setDescription('');
    setOfferType('discount');
    setPromoMessage('');
    setTerms('');
    setStartDate('');
    setExpiryDate('');
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Offers</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage promotional offers for your WhatsApp outreach campaigns.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="size-4" />
          Create Offer
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : offers.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Promotional Message</TableHead>
                <TableHead>Validity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offers.map((offer) => (
                <TableRow key={offer.id}>
                  <TableCell className="font-medium">
                    <div>{offer.name}</div>
                    {offer.description && (
                      <div className="text-xs text-muted-foreground">{offer.description}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary capitalize">
                      {offer.offer_type}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-md truncate">
                    <span className="font-mono text-xs">{offer.promotional_message}</span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {offer.start_date || offer.expiry_date ? (
                      <div>
                        {offer.start_date ?? 'Anytime'} → {offer.expiry_date ?? 'No expiry'}
                      </div>
                    ) : (
                      'Always active'
                    )}
                  </TableCell>
                  <TableCell>
                    {offer.is_active ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                        <CheckCircle2 className="size-3.5" /> Active
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Inactive</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleArchive(offer.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Archive className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-12 text-center">
          <Tag className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No offers created yet. Click Create Offer to start.</p>
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Create Promotional Offer</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Offer Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. 20% Off Weekend Special"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description (Internal)</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description for your team"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="type">Offer Type</Label>
              <select
                id="type"
                value={offerType}
                onChange={(e) => setOfferType(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="discount">Discount (% or fixed)</option>
                <option value="promo">Promotional Code</option>
                <option value="deal">Special Deal / Bundle</option>
                <option value="free_trial">Free Trial / Sample</option>
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="message">Promotional Message (WhatsApp)</Label>
              <textarea
                id="message"
                value={promoMessage}
                onChange={(e) => setPromoMessage(e.target.value)}
                placeholder="Hi {{1}}, enjoy 20% off your next order with code LAUNCH20!"
                rows={3}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="terms">Terms & Conditions</Label>
              <Input
                id="terms"
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder="Valid until end of month. One per customer."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="start">Start Date</Label>
                <Input
                  id="start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="expiry">Expiry Date</Label>
                <Input
                  id="expiry"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="size-4 animate-spin" />}
                Save Offer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
