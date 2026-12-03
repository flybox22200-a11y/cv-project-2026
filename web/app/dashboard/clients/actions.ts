"use server";

import { revalidatePath } from "next/cache";
import { getOwner } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { triggerAssess } from "@/lib/assess";

export async function retrySubmission(form: FormData) {
  const id = String(form.get("id"));
  const { supabase } = await getOwner();
  // RLS check: the user can only see their own submissions.
  const { data: sub } = await supabase.from("submissions").select("id, client_id").eq("id", id).maybeSingle();
  if (!sub) return;
  await supabaseAdmin.from("submissions").update({ status: "pending", error: null }).eq("id", id);
  try {
    await triggerAssess(id);
  } catch (e) {
    await supabaseAdmin.from("submissions").update({ status: "failed", error: String(e) }).eq("id", id);
  }
  revalidatePath(`/dashboard/clients/${sub.client_id}`);
}
