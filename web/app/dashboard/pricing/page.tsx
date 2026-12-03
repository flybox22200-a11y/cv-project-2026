import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { DAMAGE_TYPES, SEVERITIES } from "@/lib/constants";
import { PageHeader, SeverityChip } from "@/components/ui";
import { savePricing } from "./actions";

const DESCRIPTIONS: Record<string, string> = {
  dent: "Panel deformation",
  scratch: "Paint and clear-coat damage",
  crack: "Cracked panels and bumpers",
  "glass shatter": "Windshield and window glass",
  "lamp broken": "Head, tail and indicator lamps",
  "tire flat": "Deflated or damaged tyres",
};

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const { supabase, business } = await getOwner();
  if (!business) redirect("/dashboard/business");
  const { data: rules } = await supabase.from("pricing_rules").select("*").eq("business_id", business.id);
  const get = (t: string, s: string) => rules?.find((r) => r.damage_type === t && r.severity === s);

  const ranges: Record<string, string> = {
    minor: `< ${business.minor_max_pct}% of photo`,
    moderate: `${business.minor_max_pct}–${business.moderate_max_pct}%`,
    severe: `≥ ${business.moderate_max_pct}%`,
  };

  return (
    <div>
      <PageHeader
        eyebrow="Pricing"
        title="Rate card"
        description={
          <>
            Each finding is priced from the cell for its damage type and severity. Every estimate then adds a{" "}
            <span className="num text-ink-900">{business.currency} {Number(business.labor_fee).toFixed(2)}</span> labour fee and{" "}
            <span className="num text-ink-900">{business.tax_rate}%</span> tax. <Link href="/dashboard/business" className="text-ink-950 underline decoration-line-strong underline-offset-4">Change these</Link>.
          </>
        }
        actions={<button suppressHydrationWarning form="rates" className="btn">Save rate card</button>}
      />

      <div className="mb-5 space-y-2">
        {saved && <div className="notice notice-ok"><CheckCircle2 size={15} className="mt-px shrink-0" />Rate card saved. New estimates will use these prices.</div>}
        {error && <div className="notice notice-error"><AlertCircle size={15} className="mt-px shrink-0" />{error}</div>}
      </div>

      <form id="rates" action={savePricing} className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-line bg-paper/60">
                <th className="w-[210px] px-5 py-3 text-left font-mono text-[10.5px] font-medium tracking-[0.12em] text-muted uppercase">Damage type</th>
                {SEVERITIES.map((s) => (
                  <th key={s} className="border-l border-line px-4 py-3 text-left font-normal">
                    <div className="flex items-center justify-between gap-2">
                      <SeverityChip severity={s} />
                      <span className="num text-[11px] text-muted">{ranges[s]}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAMAGE_TYPES.map((t) => (
                <tr key={t} className="border-b border-line last:border-b-0">
                  <td className="px-5 py-4 align-top">
                    <div className="text-[13.5px] font-semibold capitalize text-ink-950">{t}</div>
                    <div className="mt-0.5 text-[12px] text-muted">{DESCRIPTIONS[t]}</div>
                  </td>
                  {SEVERITIES.map((s) => {
                    const r = get(t, s);
                    return (
                      <td key={s} className="border-l border-line px-4 py-3 align-top">
                        <div className="flex h-9 items-stretch overflow-hidden rounded-[7px] border border-line-strong bg-surface focus-within:border-ink-900 focus-within:ring-[3px] focus-within:ring-ink-900/8">
                          <span className="flex items-center border-r border-line bg-paper px-2 font-mono text-[11px] text-muted">{business.currency}</span>
                          <input suppressHydrationWarning name={`${t}|${s}|price`} type="number" step="0.01" min="0" defaultValue={r?.price ?? 0}
                            aria-label={`${t} ${s} price`} className="num min-w-0 flex-1 bg-transparent px-2.5 text-right text-[13.5px] outline-none" />
                        </div>
                        <input suppressHydrationWarning name={`${t}|${s}|label`} defaultValue={r?.repair_label ?? ""} placeholder="Repair description"
                          aria-label={`${t} ${s} repair description`}
                          className="mt-1.5 w-full rounded-[5px] border border-transparent bg-transparent px-1.5 py-1 text-[12px] text-muted outline-none transition placeholder:text-ink-300 hover:border-line focus:border-line-strong focus:bg-surface focus:text-ink-900" />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line bg-paper/60 px-5 py-3">
          <span className="text-[12px] text-muted">The repair description appears as the line item on the customer&apos;s estimate.</span>
          <button suppressHydrationWarning className="btn btn-sm">Save</button>
        </div>
      </form>
    </div>
  );
}
