'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { DiscoveredLead } from '@/lib/lead-discovery';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Search,
  Loader2,
  Save,
  Download,
  FileJson,
  FileSpreadsheet,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function FindLeadsPage() {
  const t = useTranslations('FindLeadsPage');

  const [niche, setNiche] = useState('');
  const [location, setLocation] = useState('');
  const [keywords, setKeywords] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<DiscoveredLead[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!niche.trim() || !location.trim()) {
      toast.error('Please enter both a business niche and a location.');
      return;
    }

    setSearching(true);
    setResults([]);
    setSelectedIds([]);

    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/lead-discovery/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({ niche, location, keywords }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Search failed');
      }

      setResults(data.results || []);
      if ((data.results || []).length === 0) {
        toast.info('No businesses found for your search criteria.');
      }
    } catch (err) {
      console.error('Lead discovery error:', err);
      toast.error(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setSearching(false);
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function selectAll() {
    setSelectedIds(results.map((r) => r.id));
  }

  function deselectAll() {
    setSelectedIds([]);
  }

  async function handleSave() {
    const selectedLeads = results.filter((r) => selectedIds.includes(r.id));
    if (selectedLeads.length === 0) {
      toast.error('Please select at least one lead to save.');
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/lead-discovery/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session
            ? { Authorization: `Bearer ${session.access_token}` }
            : {}),
        },
        body: JSON.stringify({ leads: selectedLeads }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Save failed');
      }

      toast.success(t('savedSuccess', { count: data.savedCount }));
    } catch (err) {
      console.error('Save leads error:', err);
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    const rows = [
      ['Name', 'Category', 'Phone', 'Email', 'Website', 'Location', 'Source URL'],
      ...results.map((r) => [
        r.name,
        r.category,
        r.phone ?? '',
        r.email ?? '',
        r.website ?? '',
        r.location,
        r.sourceUrl ?? '',
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadFile(`leads-${Date.now()}.csv`, csv, 'text/csv;charset=utf-8;');
  }

  function exportJson() {
    const json = JSON.stringify(results, null, 2);
    downloadFile(`leads-${Date.now()}.json`, json, 'application/json');
  }

  function exportXlsx() {
    // XLSX export via SpreadsheetML (XML) format — readable by Excel,
    // no additional dependency required.
    const header = ['Name', 'Category', 'Phone', 'Email', 'Website', 'Location', 'Source URL'];
    const body = results.map((r) => [
      r.name,
      r.category,
      r.phone ?? '',
      r.email ?? '',
      r.website ?? '',
      r.location,
      r.sourceUrl ?? '',
    ]);
    const esc = (v: string) =>
      v.replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>');
    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Leads">
  <Table>
   <Row>${header.map((h) => `<Cell><Data ss:Type="String">${esc(h)}</Data></Cell>`).join('')}</Row>
${body
  .map(
    (r) =>
      `   <Row>${r
        .map((v) => `<Cell><Data ss:Type="String">${esc(v)}</Data></Cell>`)
        .join('')}</Row>`,
  )
  .join('\n')}
  </Table>
 </Worksheet>
</Workbook>`;
    downloadFile(`leads-${Date.now()}.xls`, xml, 'application/vnd.ms-excel');
  }

  function downloadFile(filename: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 lg:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="niche">{t('nicheLabel')}</Label>
            <Input
              id="niche"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder={t('nichePlaceholder')}
              disabled={searching}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="location">{t('locationLabel')}</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('locationPlaceholder')}
              disabled={searching}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="keywords">{t('keywordsLabel')}</Label>
            <Input
              id="keywords"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder={t('keywordsPlaceholder')}
              disabled={searching}
            />
          </div>
        </div>
        <Button type="submit" disabled={searching} className="w-fit">
          {searching ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {t('searching')}
            </>
          ) : (
            <>
              <Search className="size-4" />
              {t('searchButton')}
            </>
          )}
        </Button>
      </form>

      {results.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              {t('resultsTitle')}{' '}
              <span className="text-sm font-normal text-muted-foreground">
                {t('selectedCount', { count: selectedIds.length })}
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={selectAll}>
                {t('selectAll')}
              </Button>
              <Button variant="outline" size="sm" onClick={deselectAll}>
                {t('deselectAll')}
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving || selectedIds.length === 0}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                {t('saveSelected')}
              </Button>
              <Button variant="outline" size="sm" onClick={exportCsv}>
                <Download className="size-4" />
                {t('exportCsv')}
              </Button>
 <Button variant="outline" size="sm" onClick={exportXlsx}>
                <FileSpreadsheet className="size-4" />
                {t('exportXlsx')}
              </Button>
              <Button variant="outline" size="sm" onClick={exportJson}>
                <FileJson className="size-4" />
                {t('exportJson')}
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>{t('colName')}</TableHead>
                  <TableHead>{t('colCategory')}</TableHead>
                  <TableHead>{t('colPhone')}</TableHead>
                  <TableHead>{t('colEmail')}</TableHead>
                  <TableHead>{t('colWebsite')}</TableHead>
                  <TableHead>{t('colLocation')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.includes(lead.id)}
                        onCheckedChange={() => toggleSelect(lead.id)}
                        aria-label={`Select ${lead.name}`}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>{lead.category}</TableCell>
                    <TableCell>{lead.phone}</TableCell>
                    <TableCell>{lead.email}</TableCell>
                    <TableCell>
                      {lead.website ? (
                        <a
                          href={lead.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {lead.website}
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{lead.location}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <p className="text-xs text-muted-foreground">{t('consentNote')}</p>
        </>
      )}

      {results.length === 0 && !searching && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-12 text-center">
          <Search className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t('noResults')}</p>
        </div>
      )}
    </div>
  );
}
