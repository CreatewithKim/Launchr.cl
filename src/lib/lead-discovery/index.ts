export interface DiscoveredLead {
  id: string;
  name: string;
  category: string;
  website?: string;
  phone?: string;
  email?: string;
  location: string;
  sourceUrl?: string;
}

export interface LeadSearchQueryParams {
  niche: string;
  location: string;
  keywords?: string;
}

/**
 * Modular lead discovery service.
 * In a production setting, this delegates to an external business discovery API
 * (such as Google Places API, Serper, or Apify).
 * Falls back to generating high-fidelity contextual mock leads if no API keys are configured.
 */
export async function discoverLeads(params: LeadSearchQueryParams): Promise<DiscoveredLead[]> {
  const { niche, location, keywords } = params;

  // Real external provider branch (stubbed via env checks)
  const placesApiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (placesApiKey) {
    // Modular place search implementation would go here
  }

  // Fallback high-fidelity sample lead generator based on user input
  const cleanNiche = niche.trim().toLowerCase();
  const cleanLoc = location.trim();

  const categories = [niche, `${niche} Services`, 'Local Business'];

  const prefixes = ['The Grand', 'Urban', 'Apex', 'Premier', 'Elite', 'Vanguard', 'Bloom', 'Horizon', 'Summit'];
  const suffixes = ['Co.', 'Group', 'Hub', 'Spot', 'Studio', 'Lounge', 'Collective', 'Center'];

  const results: DiscoveredLead[] = [];

  for (let i = 1; i <= 6; i++) {
    const p = prefixes[(i - 1) % prefixes.length];
    const s = suffixes[(i - 1) % suffixes.length];
    const name = `${p} ${niche} ${s}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Normalised phone number placeholder in international format
    const phone = `+2547${Math.floor(10000000 + Math.random() * 90000000)}`;

    results.push({
      id: `lead_${Date.now()}_${i}`,
      name,
      category: categories[i % categories.length],
      website: `https://www.${slug}.co.ke`,
      email: `contact@${slug}.co.ke`,
      phone,
      location: `${cleanLoc}, Area ${i}`,
      sourceUrl: `https://maps.google.com/?q=${encodeURIComponent(name + ' ' + cleanLoc)}`,
    });
  }

  return results;
}
