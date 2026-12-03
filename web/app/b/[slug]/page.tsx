import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, FileText, MapPin, Phone, ScanLine, Upload } from "lucide-react";
import { getPublishedBusiness } from "@/lib/business";
import { supabaseAdmin } from "@/lib/supabase/admin";
import ChatWidget from "@/components/ChatWidget";
import QuoteForm from "@/components/QuoteForm";
import { Logo } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getPublishedBusiness((await params).slug);
  return b ? { title: { absolute: b.name }, description: b.tagline ?? b.about ?? undefined } : {};
}

const DETECTS = ["Dents", "Scratches", "Cracks", "Broken glass", "Broken lamps", "Flat tyres"];

export default async function BusinessSite({ params }: Props) {
  const { slug } = await params;
  const b = await getPublishedBusiness(slug);
  if (!b) notFound();

  const [{ data: services }, { data: bot }] = await Promise.all([
    supabaseAdmin.from("services").select("title, description").eq("business_id", b.id).order("sort_order"),
    supabaseAdmin.from("chatbot_settings").select("greeting").eq("business_id", b.id).maybeSingle(),
  ]);
  const color = b.brand_color ?? "#e4572e";

  return (
    <div className="min-h-screen bg-surface text-ink-950" style={{ "--brand": color } as React.CSSProperties}>
      {/* ── Top bar ── */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
          <a href="#top" className="flex min-w-0 items-center gap-2.5">
            {b.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.logo_url} alt="" className="h-9 w-9 rounded-[7px] object-contain" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-[7px] text-[15px] font-semibold text-white" style={{ background: color }}>{b.name[0]}</span>
            )}
            <span className="truncate text-[15px] font-semibold tracking-[-0.015em]">{b.name}</span>
          </a>
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-ink-600 md:flex">
            {!!services?.length && <a href="#services" className="hover:text-ink-950">Services</a>}
            <a href="#quote-form" className="hover:text-ink-950">Estimate</a>
            <a href="#contact" className="hover:text-ink-950">Contact</a>
          </nav>
          <div className="flex items-center gap-3">
            {b.phone && <a href={`tel:${b.phone}`} className="num hidden text-[13px] text-ink-700 lg:block">{b.phone}</a>}
            <a href="#quote-form" className="inline-flex h-9 items-center gap-1.5 rounded-[7px] px-3.5 text-[13px] font-medium text-white transition hover:brightness-110" style={{ background: color }}>
              Free estimate <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section id="top" className="relative overflow-hidden bg-ink-950 text-white">
        {b.hero_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={b.hero_image_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        ) : (
          <div className="grid-lines absolute inset-0" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/30" />
        <div className="absolute inset-x-0 bottom-0 h-px" style={{ background: `linear-gradient(90deg, ${color}, transparent)` }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-[1.25fr_1fr] lg:py-28">
          <div className="rise">
            <div className="mb-5 flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-ink-300 uppercase">
              <span className="h-px w-6" style={{ background: color }} /> Collision &amp; body repair{b.address ? ` · ${b.address.split(",").slice(-1)[0].trim()}` : ""}
            </div>
            <h1 className="text-[42px] leading-[1.04] font-semibold tracking-[-0.035em] sm:text-[56px]">{b.name}</h1>
            {b.tagline && <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-ink-300">{b.tagline}</p>}
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#quote-form" className="inline-flex h-11 items-center gap-2 rounded-[7px] px-5 text-[14px] font-medium text-white transition hover:brightness-110" style={{ background: color }}>
                Get an estimate from a photo <ArrowRight size={16} />
              </a>
              {b.phone && (
                <a href={`tel:${b.phone}`} className="inline-flex h-11 items-center gap-2 rounded-[7px] border border-white/15 px-5 text-[14px] font-medium transition hover:bg-white/5">
                  <Phone size={15} /> Call the shop
                </a>
              )}
            </div>
          </div>

          <div className="rise hidden rounded-[12px] border border-white/10 bg-white/[0.04] p-6 backdrop-blur-md [animation-delay:120ms] lg:block">
            <div className="mb-5 font-mono text-[11px] tracking-[0.14em] text-ink-300 uppercase">Estimate in about a minute</div>
            <ol className="space-y-5">
              {[
                [Upload, "Upload a photo", "Any phone photo of the damaged area."],
                [ScanLine, "We inspect it", "Each damaged area is found and graded."],
                [FileText, "Get your estimate", "An itemised price, sent to your inbox."],
              ].map(([Icon, t, d], i) => {
                const I = Icon as typeof Upload;
                return (
                  <li key={i} className="flex gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-white/10 bg-white/[0.05]"><I size={16} style={{ color }} /></span>
                    <span>
                      <span className="block text-[14px] font-medium">{t as string}</span>
                      <span className="block text-[12.5px] text-ink-400">{d as string}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ── Info strip ── */}
      <section className="border-b border-line bg-paper">
        <div className="mx-auto grid max-w-6xl divide-y divide-line px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            [Clock, "Hours", b.opening_hours],
            [MapPin, "Location", b.address],
            [Phone, "Phone", b.phone],
          ].filter(([, , v]) => v).map(([Icon, k, v]) => {
            const I = Icon as typeof Clock;
            return (
              <div key={k as string} className="flex items-center gap-3 py-5 sm:px-6 sm:first:pl-0">
                <I size={16} className="text-ink-400" />
                <div>
                  <div className="eyebrow">{k as string}</div>
                  <div className="mt-0.5 text-[13.5px] text-ink-900">{v as string}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── About & services ── */}
      {(b.about || !!services?.length) && (
        <section id="services" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <div className="eyebrow mb-3">About the shop</div>
              <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.025em]">Repairs done properly, priced openly.</h2>
              {b.about && <p className="mt-4 text-[14.5px] leading-relaxed whitespace-pre-wrap text-ink-600">{b.about}</p>}
            </div>
            {!!services?.length && (
              <div className="grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2">
                {services.map((s, i) => (
                  <div key={s.title} className="bg-surface p-6">
                    <div className="num mb-6 text-[12px]" style={{ color }}>{String(i + 1).padStart(2, "0")}</div>
                    <div className="text-[15px] font-semibold tracking-[-0.01em]">{s.title}</div>
                    {s.description && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.description}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── Estimate ── */}
      <section id="quote-form" className="scroll-mt-16 border-y border-line bg-paper">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <div className="eyebrow mb-3">Online estimate</div>
            <h2 className="text-[30px] leading-tight font-semibold tracking-[-0.025em]">Send a photo.<br />Get a price by email.</h2>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-ink-600">
              Your photo is inspected automatically and priced from our standard repair rates. Your estimate arrives by email,
              usually within a minute. We confirm the final price when we see the car.
            </p>
            <div className="mt-8">
              <div className="eyebrow mb-3">What we can assess from a photo</div>
              <div className="flex flex-wrap gap-2">
                {DETECTS.map((d) => <span key={d} className="rounded-full border border-line-strong bg-surface px-3 py-1 text-[12.5px] text-ink-700">{d}</span>)}
              </div>
            </div>
          </div>
          <QuoteForm slug={b.slug} color={color} />
        </div>
      </section>

      {/* ── Contact / footer ── */}
      <footer id="contact" className="bg-ink-950 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="text-[18px] font-semibold tracking-[-0.015em]">{b.name}</div>
            {b.tagline && <p className="mt-2 max-w-xs text-[13px] text-ink-400">{b.tagline}</p>}
          </div>
          <div className="space-y-2 text-[13px]">
            <div className="eyebrow text-ink-400!">Visit</div>
            {b.address && <div className="text-ink-300">{b.address}</div>}
            {b.opening_hours && <div className="text-ink-300">{b.opening_hours}</div>}
          </div>
          <div className="space-y-2 text-[13px]">
            <div className="eyebrow text-ink-400!">Contact</div>
            {b.phone && <a href={`tel:${b.phone}`} className="num block text-ink-300 hover:text-white">{b.phone}</a>}
            {b.email && <a href={`mailto:${b.email}`} className="block text-ink-300 hover:text-white">{b.email}</a>}
          </div>
        </div>
        <div className="border-t border-white/[0.07]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[11.5px] text-ink-500">
            <span>© {new Date().getFullYear()} {b.name}</span>
            <Link href="/" className="flex items-center gap-2 transition hover:text-ink-300">Estimates by <Logo inverted className="scale-90 opacity-70" /></Link>
          </div>
        </div>
      </footer>

      <ChatWidget slug={b.slug} color={color} greeting={bot?.greeting ?? "Hi! How can I help?"} businessName={b.name} />
    </div>
  );
}
