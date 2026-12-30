import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireRole("agent");

    const { id } = await params;
    const body = await request.json().catch(() => null);
    const { lead_status } = body || {};

    // Valid values: new, contacted, interested, qualified, not_interested, converted
    const validStatuses = ['new', 'contacted', 'interested', 'qualified', 'not_interested', 'converted'];
    if (lead_status && !validStatuses.includes(lead_status)) {
      return NextResponse.json(
        { error: "Invalid lead_status. Must be one of: new, contacted, interested, qualified, not_interested, converted." },
        { status: 400 }
      );
    }

    const { error } = await ctx.supabase
      .from("contacts")
      .update({ lead_status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("account_id", ctx.accountId);

    if (error) throw error;

    return NextResponse.json({ success: true, lead_status });
  } catch (err) {
    return toErrorResponse(err);
  }
}
