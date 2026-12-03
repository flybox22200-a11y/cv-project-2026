"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getOwner } from "@/lib/supabase/server";
import { DAMAGE_TYPES, SEVERITIES } from "@/lib/constants";

export async function savePricing(form: FormData) {
  const { supabase, business } = await getOwner();
  if (!business) return;
  const rows = DAMAGE_TYPES.flatMap((t) =>
    SEVERITIES.map((s) => ({
      business_id: business.id,
      damage_type: t,
      severity: s,
      repair_label: String(form.get(`${t}|${s}|label`) ?? "").trim() || `${t} repair (${s})`,
      price: Math.max(0, Number(form.get(`${t}|${s}|price`)) || 0),
    })),
  );
  const { error } = await supabase.from("pricing_rules").upsert(rows, { onConflict: "business_id,damage_type,severity" });
  revalidatePath("/dashboard/pricing");
  redirect(error ? `/dashboard/pricing?error=${encodeURIComponent(error.message)}` : "/dashboard/pricing?saved=1");
}
