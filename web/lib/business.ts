import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

const PUBLIC_FIELDS =
  "id, slug, name, tagline, about, phone, email, address, opening_hours, logo_url, hero_image_url, brand_color";

export async function getPublishedBusiness(slug: string) {
  const { data } = await supabaseAdmin
    .from("businesses")
    .select(PUBLIC_FIELDS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  return data;
}
