import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/rate-limit";
import { getT } from "@/lib/i18n/translate";

const t = getT("Api");

export async function GET(request: Request) {
  try {
    const ctx = await requireRole("agent");
    const url = new URL(request.url);
    const includeArchived = url.searchParams.get("archived") === "true";

    let query = ctx.supabase
      .from("offers")
      .select("*")
      .eq("account_id", ctx.accountId)
      .order("created_at", { ascending: false });

    if (!includeArchived) {
      query = query.eq("is_archived", false);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ offers: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireRole("agent");

    const limit = checkRateLimit(`admin:offers:${ctx.userId}`, RATE_LIMITS.adminAction);
    if (!limit.success) return rateLimitResponse(limit);

    const body = await request.json().catch(() => null);
    const {
      name,
      description,
      offer_type,
      promotional_message,
      terms_and_conditions,
      start_date,
      expiry_date,
    } = body || {};

    if (!name || typeof name !== "string" || !promotional_message || typeof promotional_message !== "string") {
      return NextResponse.json(
        { error: "Offer name and promotional message are required." },
        { status: 400 }
      );
    }

    const { data, error } = await ctx.supabase
      .from("offers")
      .insert({
        account_id: ctx.accountId,
        name: name.trim(),
        description: description?.trim() || null,
        offer_type: offer_type || "discount",
        promotional_message: promotional_message.trim(),
        terms_and_conditions: terms_and_conditions?.trim() || null,
        start_date: start_date || null,
        expiry_date: expiry_date || null,
        is_active: true,
        is_archived: false,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ offer: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
