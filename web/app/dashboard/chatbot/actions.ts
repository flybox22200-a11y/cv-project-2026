"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getOwner } from "@/lib/supabase/server";

export async function saveChatbot(form: FormData) {
  const { supabase, business } = await getOwner();
  if (!business) return;
  await supabase.from("chatbot_settings").upsert({
    business_id: business.id,
    system_prompt: String(form.get("system_prompt") ?? "").slice(0, 8000),
    greeting: String(form.get("greeting") ?? "").slice(0, 300),
  });
  revalidatePath("/dashboard/chatbot");
  redirect("/dashboard/chatbot?saved=1");
}
