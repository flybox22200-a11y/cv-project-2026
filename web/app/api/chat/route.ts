import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getPublishedBusiness } from "@/lib/business";
import { clientIp, rateLimit } from "@/lib/ratelimit";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const Body = z.object({
  slug: z.string().min(1),
  sessionId: z.uuid().nullable().optional(),
  message: z.string().trim().min(1).max(1000),
});

export async function POST(req: Request) {
  if (!rateLimit(`chat:${clientIp(req)}`, 30, 5 * 60_000)) {
    return NextResponse.json({ error: "you're sending messages too quickly" }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid request" }, { status: 400 });
  const { slug, message } = parsed.data;

  const business = await getPublishedBusiness(slug);
  if (!business) return NextResponse.json({ error: "business not found" }, { status: 404 });

  // Reuse the session only if it belongs to this business.
  let sessionId = parsed.data.sessionId ?? null;
  if (sessionId) {
    const { data } = await supabaseAdmin.from("chat_sessions").select("id").eq("id", sessionId).eq("business_id", business.id).maybeSingle();
    if (!data) sessionId = null;
  }
  if (!sessionId) {
    const { data, error } = await supabaseAdmin.from("chat_sessions").insert({ business_id: business.id }).select("id").single();
    if (error) return NextResponse.json({ error: "could not start chat" }, { status: 500 });
    sessionId = data.id as string;
  }

  const [{ data: settings }, { data: services }, { data: history }] = await Promise.all([
    supabaseAdmin.from("chatbot_settings").select("system_prompt").eq("business_id", business.id).maybeSingle(),
    supabaseAdmin.from("services").select("title, description").eq("business_id", business.id),
    supabaseAdmin.from("chat_messages").select("role, content").eq("session_id", sessionId).order("created_at", { ascending: false }).limit(20),
  ]);

  const facts = [
    `Business name: ${business.name}`,
    business.tagline && `Tagline: ${business.tagline}`,
    business.about && `About: ${business.about}`,
    business.address && `Address: ${business.address}`,
    business.phone && `Phone: ${business.phone}`,
    business.email && `Email: ${business.email}`,
    business.opening_hours && `Opening hours: ${business.opening_hours}`,
    services?.length && `Services: ${services.map((s) => `${s.title}${s.description ? ` (${s.description})` : ""}`).join("; ")}`,
  ].filter(Boolean).join("\n");

  const systemInstruction = `${settings?.system_prompt ?? "You are a helpful assistant for an auto body repair shop."}

BUSINESS FACTS (use these, do not invent others):
${facts}

RULES (always apply):
- You are chatting on the business's website. Keep replies short and friendly (1-4 sentences), plain text, no markdown.
- When someone wants a price, estimate, quote or repair, tell them to fill in the quote form on this page and include the exact text "#quote-form" (it becomes a link). The form asks for name, email, address, car make/model and a photo of the damage; the AI-generated quote is emailed in about a minute.
- Never quote or guess prices yourself. Never claim to see photos in this chat.
- If you don't know something, suggest they contact the business directly.`;

  const contents = [
    ...(history ?? []).reverse().map((m) => ({ role: m.role as "user" | "model", parts: [{ text: m.content as string }] })),
    { role: "user" as const, parts: [{ text: message }] },
  ];

  let reply: string;
  try {
    const res = await ai.models.generateContent({ model: MODEL, contents, config: { systemInstruction, temperature: 0.4 } });
    reply = res.text?.trim() || "Sorry, I didn't catch that. Could you rephrase?";
  } catch (e) {
    console.error("gemini error", e);
    return NextResponse.json({ error: "the assistant is unavailable right now" }, { status: 502 });
  }

  await supabaseAdmin.from("chat_messages").insert([
    { session_id: sessionId, role: "user", content: message },
    { session_id: sessionId, role: "model", content: reply },
  ]);
  await supabaseAdmin.from("chat_sessions").update({ last_message_at: new Date().toISOString() }).eq("id", sessionId);

  return NextResponse.json({ sessionId, reply });
}
