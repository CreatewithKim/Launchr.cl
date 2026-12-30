import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";

export async function GET(request: Request) {
  try {
    const ctx = await requireRole("agent");

    const { data, error } = await ctx.supabase
      .from("outreach_campaigns")
      .select(`
        *,
        offer:offers(id, name, promotional_message),
        broadcast:broadcasts(id, name, status, total_recipients, sent_count, delivered_count, read_count, failed_count)
      `)
      .eq("account_id", ctx.accountId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ campaigns: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireRole("agent");

    const body = await request.json().catch(() => null);
    const {
      name,
      description,
      objective,
      offer_id,
      template_name,
      template_language,
      template_variables,
      audience_filter,
    } = body || {};

    if (!name || typeof name !== "string") {
      return NextResponse.json(
        { error: "Campaign name is required." },
        { status: 400 }
      );
    }

    // 1. Create underlying broadcast record in waCRM broadcast infrastructure
    const { data: broadcast, error: broadcastError } = await ctx.supabase
      .from("broadcasts")
      .insert({
        user_id: ctx.userId,
        name: `Launchr: ${name}`,
        template_name: template_name || "hello_world",
        template_language: template_language || "en_US",
        template_variables: template_variables || {},
        audience_filter: audience_filter || {},
        status: "draft",
      })
      .select("id")
      .single();

    if (broadcastError) {
      console.error("Error creating underlying broadcast:", broadcastError);
      return NextResponse.json(
        { error: "Failed to initialize broadcast infrastructure for campaign." },
        { status: 500 }
      );
    }

    // 2. Create outreach campaign linked to the broadcast and optional offer
    const { data: campaign, error: campaignError } = await ctx.supabase
      .from("outreach_campaigns")
      .insert({
        account_id: ctx.accountId,
        broadcast_id: broadcast.id,
        offer_id: offer_id || null,
        name: name.trim(),
        description: description?.trim() || null,
        objective: objective?.trim() || null,
        status: "draft",
      })
      .select(`
        *,
        offer:offers(id, name, promotional_message),
        broadcast:broadcasts(id, name, status)
      `)
      .single();

    if (campaignError) throw campaignError;

    return NextResponse.json({ campaign });
  } catch (err) {
    return toErrorResponse(err);
  }
}
