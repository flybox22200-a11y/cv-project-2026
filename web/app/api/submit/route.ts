import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPublishedBusiness } from "@/lib/business";
import { triggerAssess } from "@/lib/assess";
import { clientIp, rateLimit } from "@/lib/ratelimit";

const Schema = z.object({
  slug: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().min(1).max(300),
  car_make: z.string().trim().min(1).max(50),
  car_model: z.string().trim().min(1).max(50),
  car_year: z.coerce.number().int().min(1950).max(2100).optional().or(z.literal("").transform(() => undefined)),
  chat_session_id: z.uuid().optional(),
});
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function POST(req: Request) {
  if (!rateLimit(`submit:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many submissions, please try again later." }, { status: 429 });
  }
  const form = await req.formData();
  const photo = form.get("photo");
  const fields = Object.fromEntries([...form.entries()].filter(([k, v]) => k !== "photo" && typeof v === "string" && v !== ""));
  const parsed = Schema.safeParse(fields);
  if (!parsed.success) return NextResponse.json({ error: "Please check the form fields." }, { status: 400 });
  if (!(photo instanceof File) || !IMAGE_TYPES.includes(photo.type) || photo.size > 10_000_000) {
    return NextResponse.json({ error: "Please upload a JPG, PNG or WebP photo under 10 MB." }, { status: 400 });
  }
  const d = parsed.data;

  const business = await getPublishedBusiness(d.slug);
  if (!business) return NextResponse.json({ error: "Business not found" }, { status: 404 });

  const { data: client, error: cErr } = await supabaseAdmin
    .from("clients")
    .upsert(
      { business_id: business.id, name: d.name, email: d.email, phone: d.phone ?? null, address: d.address },
      { onConflict: "business_id,email" },
    )
    .select("id")
    .single();
  if (cErr) return NextResponse.json({ error: "Could not save your details" }, { status: 500 });

  const submissionId = crypto.randomUUID();
  const ext = photo.type.split("/")[1].replace("jpeg", "jpg");
  const imagePath = `${business.id}/${submissionId}.${ext}`;
  const { error: upErr } = await supabaseAdmin.storage
    .from("car-photos")
    .upload(imagePath, photo, { contentType: photo.type });
  if (upErr) return NextResponse.json({ error: "Photo upload failed" }, { status: 500 });

  // Only link chat sessions that belong to this business.
  let chatSessionId: string | null = null;
  if (d.chat_session_id) {
    const { data: s } = await supabaseAdmin.from("chat_sessions").select("id").eq("id", d.chat_session_id).eq("business_id", business.id).maybeSingle();
    if (s) {
      chatSessionId = s.id;
      await supabaseAdmin.from("chat_sessions").update({ client_id: client.id }).eq("id", s.id);
    }
  }

  const { error: sErr } = await supabaseAdmin.from("submissions").insert({
    id: submissionId,
    business_id: business.id,
    client_id: client.id,
    chat_session_id: chatSessionId,
    car_make: d.car_make,
    car_model: d.car_model,
    car_year: d.car_year ?? null,
    image_path: imagePath,
  });
  if (sErr) return NextResponse.json({ error: "Could not save submission" }, { status: 500 });

  try {
    await triggerAssess(submissionId);
  } catch (e) {
    await supabaseAdmin.from("submissions").update({ status: "failed", error: `Could not reach assessment API: ${e}` }).eq("id", submissionId);
  }
  return NextResponse.json({ ok: true });
}
