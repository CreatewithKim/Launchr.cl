import { NextResponse } from "next/server";
import { requireRole, toErrorResponse } from "@/lib/auth/account";
import { findExistingContact } from "@/lib/contacts/dedupe";
import { parseInternationalPhone } from "@/lib/whatsapp/phone-utils";
import type { DiscoveredLead } from "@/lib/lead-discovery";

export async function POST(request: Request) {
  try {
    const ctx = await requireRole("agent");

    const body = await request.json().catch(() => null);
    const { leads, searchId } = body || {};

    if (!Array.isArray(leads) || leads.length === 0) {
      return NextResponse.json(
        { error: "No leads provided to save." },
        { status: 400 }
      );
    }

    const savedResults = [];
    let savedCount = 0;
    let skippedCount = 0;

    for (const lead of leads as DiscoveredLead[]) {
      // 1. Validate & Normalize phone
      const normalizedPhone = parseInternationalPhone(lead.phone);
      if (!normalizedPhone) {
        skippedCount++;
        continue;
      }

      // 2. Check for existing contact
      const existing = await findExistingContact(
        ctx.supabase,
        ctx.accountId,
        normalizedPhone
      );

      let contactId;

      if (existing) {
        contactId = existing.id;
        // Optionally update existing contact name if it was null?
        // Spec doesn't require update, but we'll use existing ID for provenance
      } else {
        // 3. Create new contact
        const { data: newContact, error: contactError } = await ctx.supabase
          .from("contacts")
          .insert({
            account_id: ctx.accountId,
            phone: normalizedPhone,
            name: lead.name,
            email: lead.email || null,
            // You might want to map location to a custom field or address if waCRM has it
          })
          .select("id")
          .single();

        if (contactError) {
          console.error("Error creating contact:", contactError);
          skippedCount++;
          continue;
        }
        contactId = newContact.id;
        savedCount++;
      }

      // 4. Record lead source
      await ctx.supabase.from("lead_sources").insert({
        account_id: ctx.accountId,
        contact_id: contactId,
        search_id: searchId || null,
        source_name: "Lead Discovery",
        source_url: lead.sourceUrl || null,
        raw_data: lead,
      });

      // 5. Record initial consent (status: pending)
      // Per spec: "discovering a public business phone number does not automatically establish permission"
      await ctx.supabase.from("consent_records").insert({
        account_id: ctx.accountId,
        contact_id: contactId,
        channel: "whatsapp",
        status: "pending",
        source: "lead_discovery",
      });

      savedResults.push({ leadId: lead.id, contactId });
    }

    return NextResponse.json({
      success: true,
      savedCount,
      skippedCount,
      results: savedResults,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
