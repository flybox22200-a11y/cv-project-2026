"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOwner } from "@/lib/supabase/server";

const str = z.string().trim().max(2000).optional().transform((v) => v || null);
const num = z.coerce.number().min(0);

const BusinessSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,40}$/, "Slug: 3-40 lowercase letters, numbers or dashes"),
  tagline: str, about: str, phone: str, email: str, address: str, opening_hours: str,
  brand_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
  currency: z.string().trim().toUpperCase().length(3),
  tax_rate: num.max(100), labor_fee: num,
  minor_max_pct: num.max(100), moderate_max_pct: num.max(100),
  published: z.preprocess((v) => v === "on", z.boolean()),
});

async function uploadAsset(file: File | null, userId: string, kind: string) {
  if (!file || file.size === 0) return undefined;
  if (!file.type.startsWith("image/") || file.size > 5_000_000) throw new Error("Images must be under 5 MB");
  const { supabase } = await getOwner();
  const path = `${userId}/${kind}-${Date.now()}.${file.name.split(".").pop() || "png"}`;
  const { error } = await supabase.storage.from("business-assets").upload(path, file, { contentType: file.type, upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from("business-assets").getPublicUrl(path).data.publicUrl;
}

export async function saveBusiness(form: FormData) {
  const { supabase, user, business } = await getOwner();
  if (!user) redirect("/login");

  const parsed = BusinessSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    redirect("/dashboard/business?error=" + encodeURIComponent(parsed.error.issues.map((i) => `${i.path}: ${i.message}`).join("; ")));
  }
  const data = parsed.data;
  if (data.moderate_max_pct <= data.minor_max_pct) {
    redirect("/dashboard/business?error=" + encodeURIComponent("Moderate threshold must be larger than minor threshold"));
  }

  let logo_url, hero_image_url;
  try {
    logo_url = await uploadAsset(form.get("logo") as File | null, user.id, "logo");
    hero_image_url = await uploadAsset(form.get("hero") as File | null, user.id, "hero");
  } catch (e) {
    redirect("/dashboard/business?error=" + encodeURIComponent((e as Error).message));
  }
  const row = { ...data, ...(logo_url && { logo_url }), ...(hero_image_url && { hero_image_url }) };

  const { error } = business
    ? await supabase.from("businesses").update(row).eq("id", business.id)
    : await supabase.from("businesses").insert({ ...row, owner_id: user.id });
  if (error) {
    const msg = error.code === "23505" ? "That slug is already taken" : error.message;
    redirect("/dashboard/business?error=" + encodeURIComponent(msg));
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/b/${data.slug}`);
  redirect("/dashboard/business?saved=1");
}

export async function addService(form: FormData) {
  const { supabase, business } = await getOwner();
  if (!business) return;
  const title = String(form.get("title") ?? "").trim();
  if (!title) return;
  await supabase.from("services").insert({
    business_id: business.id,
    title,
    description: String(form.get("description") ?? "").trim() || null,
  });
  revalidatePath("/dashboard/business");
}

export async function deleteService(form: FormData) {
  const { supabase } = await getOwner();
  await supabase.from("services").delete().eq("id", String(form.get("id")));
  revalidatePath("/dashboard/business");
}
