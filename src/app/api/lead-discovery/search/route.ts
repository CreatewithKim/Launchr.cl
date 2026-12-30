import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { discoverLeads } from "@/lib/lead-discovery";

export async function POST(request: Request) {
  try {
    const ctx = await requireRole("agent");

    const body = await request.json().catch(() => null);
    const { niche, location, keywords } = body || {};

    if (!niche || typeof niche !== "string" || !location || typeof location !== "string") {
      return NextResponse.json(
        { error: "Niche and Location are required fields." },
        { status: 400 }
      );
    }

    // Call modular discovery service
    const results = await discoverLeads({ niche, location, keywords });

    // Store search record for history & provenance
    await ctx.supabase.from("lead_discovery_searches").insert({
      account_id: ctx.accountId,
      user_id: ctx.userId,
      niche,
      location,
      keywords: keywords || null,
      source: "web_discovery",
      results_count: results.length,
    });

    return NextResponse.json({ results });
  } catch (err) {
    return toErrorResponse(err);
  }
}
