import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, FileText, MessageSquare, ScanLine } from "lucide-react";
import { Logo, SeverityChip } from "@/components/ui";
import sample from "@/lib/sample-detections.json";

// Default price list (matches the seed in 0001_init.sql)
const BASE: Record<string, number> = { dent: 150, scratch: 80, crack: 200, "glass shatter": 300, "lamp broken": 180, "tire flat": 60 };
const MULT: Record<string, number> = { minor: 1, moderate: 1.8, severe: 3 };
const lines = (sample as { damage_type: string; severity: string; confidence: number; area_pct: number }[]).map((d) => ({
  ...d,
  price: BASE[d.damage_type] * MULT[d.severity],
}));
const subtotal = lines.reduce((s, l) => s + l.price, 0);
const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

const STEPS = [
  { n: "01", icon: MessageSquare, title: "Customer asks", body: "Your website assistant answers questions in your voice and sends people who want a price to the estimate form." },
  { n: "02", icon: ScanLine, title: "Photo is inspected", body: "A detector trained on thousands of damaged vehicles finds dents, scratches, cracks, broken glass, lamps and flat tyres, and grades each one." },
  { n: "03", icon: FileText, title: "Estimate is sent", body: "Each finding is priced from your own rate card. The customer gets an itemised estimate by email. You get the lead, photos and chat history." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-paper">
      {/* ── Nav ── */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo inverted />
          <nav className="flex items-center gap-2">
            <Link href="/login" className="hidden h-9 items-center px-3 text-[13px] font-medium text-ink-300 transition hover:text-white sm:inline-flex">Sign in</Link>
            <Link href="/signup" className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-white px-3.5 text-[13px] font-medium text-ink-950 transition hover:bg-paper">
              Start free <ArrowRight size={14} />
            </Link>
          </nav>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="grid-lines relative overflow-hidden bg-ink-950 pt-32 pb-24 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_40%,rgba(228,87,46,0.10),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1fr_1.15fr]">
          <div className="rise">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] tracking-[0.12em] text-ink-300 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" /> For collision repair shops
            </div>
            <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-[58px]">
              From damage photo<br />
              to itemised estimate<br />
              <span className="text-ink-400">before they call</span> <span className="text-signal">anyone else.</span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ink-300">
              QuoteLens gives your shop a website that inspects damage photos, prices each repair from your rate card and
              emails the customer an estimate within a minute.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn-signal h-11 px-5 text-[14px]">Set up your shop <ArrowRight size={16} /></Link>
              <Link href="/b/demo-autobody" className="inline-flex h-11 items-center gap-2 rounded-[7px] border border-white/15 px-5 text-[14px] font-medium text-white transition hover:bg-white/5">
                View a live shop site
              </Link>
            </div>
          </div>

          {/* Product shot: a real detection from the CarDD model */}
          <div className="rise relative [animation-delay:120ms]">
            <div className="reg-marks overflow-hidden rounded-[6px] border border-white/10 bg-ink-900 shadow-float">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 font-mono text-[10.5px] tracking-[0.12em] text-ink-400 uppercase">
                <span className="flex items-center gap-2"><Camera size={12} /> Intake · 2019 Toyota Camry</span>
                <span className="text-signal">{lines.length} findings</span>
              </div>
              <div className="relative">
                <Image src="/sample/annotated.jpg" alt="Car photo with detected damage regions outlined" width={1000} height={667} className="block h-auto w-full" priority />
                <div className="scanline pointer-events-none absolute inset-x-0 h-px bg-signal/70 shadow-[0_0_12px_2px_rgba(228,87,46,0.5)]" />
              </div>
            </div>
            <div className="absolute -bottom-10 -left-6 hidden w-[300px] rounded-[10px] border border-line bg-surface text-ink-950 shadow-float sm:block">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <span className="eyebrow">Estimate</span>
                <span className="num text-[11px] text-muted">EST-8F21C0</span>
              </div>
              <ul className="divide-y divide-line">
                {lines.slice(0, 4).map((l, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-4 py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <SeverityChip severity={l.severity} />
                      <span className="truncate text-[12.5px] capitalize">{l.damage_type}</span>
                    </span>
                    <span className="num text-[12px]">{usd(l.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-line bg-paper/60 px-4 py-2.5">
                <span className="text-[12px] text-muted">+{lines.length - 4} more · subtotal</span>
                <span className="num text-[14px] font-medium">{usd(subtotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Spec strip ── */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-line px-5 md:grid-cols-4 md:divide-x">
          {[
            ["6", "damage classes detected"],
            ["3", "severity grades per finding"],
            ["<60s", "photo to inbox"],
            ["18", "rates on your price card"],
          ].map(([k, v]) => (
            <div key={v} className="px-2 py-7 md:px-6">
              <div className="num text-[30px] font-medium tracking-tight text-ink-950">{k}</div>
              <div className="mt-1 text-[12.5px] text-muted">{v}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="mb-12 max-w-xl">
          <div className="eyebrow mb-3">How it works</div>
          <h2 className="text-[32px] leading-tight font-semibold tracking-[-0.025em]">One intake flow, from first message to priced estimate.</h2>
        </div>
        <div className="grid gap-px overflow-hidden rounded-[10px] border border-line bg-line md:grid-cols-3">
          {STEPS.map(({ n, icon: Icon, title, body }) => (
            <div key={n} className="bg-surface p-7">
              <div className="mb-10 flex items-center justify-between">
                <span className="num text-[12px] text-signal">{n}</span>
                <Icon size={18} className="text-ink-400" strokeWidth={1.75} />
              </div>
              <h3 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Rate card explainer ── */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 lg:grid-cols-2">
          <div>
            <div className="eyebrow mb-3">Your rates, not ours</div>
            <h2 className="text-[32px] leading-tight font-semibold tracking-[-0.025em]">Every estimate comes from a rate card you control.</h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">
              Set a price and a repair description for each damage type at each severity. Add a flat labour fee and tax. Severity
              is measured from how much of the photo the damage covers, using thresholds you choose. The same photo always
              gets the same price.
            </p>
          </div>
          <div className="panel overflow-hidden">
            <table className="table">
              <thead><tr><th>Damage</th><th className="text-right">Minor</th><th className="text-right">Moderate</th><th className="text-right">Severe</th></tr></thead>
              <tbody>
                {Object.entries(BASE).map(([t, b]) => (
                  <tr key={t}>
                    <td className="capitalize">{t}</td>
                    {[1, 1.8, 3].map((m) => <td key={m} className="num text-right text-[12.5px]">{usd(b * m)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="grid-lines relative overflow-hidden rounded-[14px] bg-ink-950 px-8 py-14 text-white sm:px-14">
          <div className="relative flex flex-wrap items-end justify-between gap-8">
            <div className="max-w-lg">
              <h2 className="text-[30px] leading-tight font-semibold tracking-[-0.025em]">Your shop&apos;s intake desk, open around the clock.</h2>
              <p className="mt-3 text-[14px] text-ink-300">Set up your site, price card and assistant in about ten minutes.</p>
            </div>
            <Link href="/signup" className="btn-signal h-11 px-5 text-[14px]">Create your shop <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8">
          <Logo />
          <span className="font-mono text-[11px] text-muted">Detection model trained on the CarDD dataset</span>
        </div>
      </footer>
    </div>
  );
}
