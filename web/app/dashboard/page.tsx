import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Inbox } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { DAMAGE_TYPES, money } from "@/lib/constants";
import { Avatar, EmptyState, PageHeader, StatusChip, shortId } from "@/components/ui";
import AutoRefresh from "@/components/AutoRefresh";

type Sub = {
  id: string; status: string; car_make: string; car_model: string; created_at: string; client_id: string;
  clients: { name: string } | null; quotes: { total: number; currency: string } | null;
};

export default async function Overview() {
  const { supabase, business } = await getOwner();
  if (!business) redirect("/dashboard/business");

  const since = new Date(Date.now() - 13 * 86400_000);
  since.setHours(0, 0, 0, 0);

  const [clients, chats, subsRes, quotesRes, detsRes, services, bot] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("chat_sessions").select("id", { count: "exact", head: true }),
    supabase.from("submissions").select("id, status, car_make, car_model, created_at, client_id, clients(name), quotes(total, currency)").order("created_at", { ascending: false }).limit(200),
    supabase.from("quotes").select("total"),
    supabase.from("detections").select("damage_type"),
    supabase.from("services").select("id", { count: "exact", head: true }),
    supabase.from("chatbot_settings").select("updated_at").maybeSingle(),
  ]);
  const subs = (subsRes.data ?? []) as unknown as Sub[];
  const quotes = quotesRes.data ?? [];
  const quoted = quotes.reduce((s, q) => s + Number(q.total), 0);
  const avg = quotes.length ? quoted / quotes.length : 0;
  const busy = subs.some((s) => s.status === "pending" || s.status === "processing");

  // 14-day volume
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86400_000);
    return { key: d.toISOString().slice(0, 10), label: d.toLocaleDateString("en-US", { day: "numeric" }), count: 0 };
  });
  subs.forEach((s) => {
    const day = days.find((d) => d.key === new Date(s.created_at).toISOString().slice(0, 10));
    if (day) day.count++;
  });
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  // Damage mix
  const mix = DAMAGE_TYPES.map((t) => ({ t, n: (detsRes.data ?? []).filter((d) => d.damage_type === t).length }));
  const maxMix = Math.max(1, ...mix.map((m) => m.n));

  const checklist = [
    { done: !!business.about && !!business.phone, label: "Add shop details & contact info", href: "/dashboard/business" },
    { done: !!business.logo_url, label: "Upload your logo", href: "/dashboard/business" },
    { done: (services.count ?? 0) > 0, label: "List the services you offer", href: "/dashboard/business" },
    { done: !!bot.data && bot.data.updated_at !== business.created_at, label: "Review the assistant's instructions", href: "/dashboard/chatbot" },
    { done: business.published, label: "Publish your site", href: "/dashboard/business" },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const kpis = [
    { label: "Estimates sent", value: String(quotes.length) },
    { label: "Total quoted", value: money(quoted, business.currency) },
    { label: "Average estimate", value: money(avg, business.currency) },
    { label: "Conversations", value: String(chats.count ?? 0), sub: `${clients.count ?? 0} became clients` },
  ];

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div>
      <AutoRefresh active={busy} />
      <PageHeader eyebrow={today} title="Overview" description={`Intake activity for ${business.name}.`}
        actions={<Link href="/dashboard/clients" className="btn-ghost">All clients <ArrowRight size={14} /></Link>} />

      {/* KPI strip */}
      <div className="panel grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
        {kpis.map((k, i) => (
          <div key={k.label} className={`px-5 py-5 ${i < 2 ? "border-b border-line lg:border-b-0" : ""} ${i % 2 === 0 ? "border-r border-line lg:border-r-0" : ""}`}>
            <div className="eyebrow">{k.label}</div>
            <div className="num mt-2.5 text-[24px] font-medium tracking-tight text-ink-950">{k.value}</div>
            {k.sub && <div className="mt-0.5 text-[12px] text-muted">{k.sub}</div>}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Volume chart */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">Submissions · last 14 days</span>
            <span className="num text-[12px] text-muted">{days.reduce((s, d) => s + d.count, 0)} total</span>
          </div>
          <div className="flex h-[180px] items-end gap-1.5 px-5 pt-6 pb-3">
            {days.map((d, i) => (
              <div key={d.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="relative w-full flex-1">
                  <div
                    className={`absolute inset-x-0 bottom-0 rounded-t-[3px] transition-colors ${i === days.length - 1 ? "bg-signal" : "bg-ink-900 group-hover:bg-ink-600"}`}
                    style={{ height: d.count ? `${(d.count / maxDay) * 100}%` : "2px", opacity: d.count ? 1 : 0.15 }}
                    title={`${d.key}: ${d.count}`}
                  />
                </div>
                <span className="num text-[10px] text-ink-400">{d.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Damage mix */}
        <div className="panel">
          <div className="panel-head"><span className="panel-title">Damage mix</span><span className="num text-[12px] text-muted">{(detsRes.data ?? []).length} findings</span></div>
          <ul className="space-y-3 px-5 py-5">
            {mix.map(({ t, n }) => (
              <li key={t} className="grid grid-cols-[96px_1fr_28px] items-center gap-3 text-[12.5px]">
                <span className="truncate capitalize text-ink-700">{t}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-paper-2">
                  <span className="block h-full rounded-full bg-ink-900" style={{ width: `${(n / maxMix) * 100}%` }} />
                </span>
                <span className="num text-right text-muted">{n}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* Recent estimates */}
        <div className="panel overflow-hidden">
          <div className="panel-head"><span className="panel-title">Recent estimates</span></div>
          {subs.length ? (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Ref</th><th>Client</th><th>Vehicle</th><th>Status</th><th className="text-right">Estimate</th></tr></thead>
                <tbody>
                  {subs.slice(0, 6).map((s) => (
                    <tr key={s.id}>
                      <td className="num text-[11.5px] text-muted">{shortId(s.id)}</td>
                      <td>
                        <Link href={`/dashboard/clients/${s.client_id}`} className="flex items-center gap-2.5 font-medium text-ink-950 hover:underline">
                          <Avatar name={s.clients?.name ?? "?"} size={24} />{s.clients?.name}
                        </Link>
                      </td>
                      <td className="text-ink-700">{s.car_make} {s.car_model}</td>
                      <td><StatusChip status={s.status} /></td>
                      <td className="num text-right">{s.quotes ? money(s.quotes.total, s.quotes.currency) : <span className="text-ink-300">n/a</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<Inbox size={18} />} title="No estimates yet">
              When customers submit photos on your site, estimates appear here.
            </EmptyState>
          )}
        </div>

        {/* Setup checklist */}
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">Shop setup</span>
            <span className="num text-[12px] text-muted">{doneCount}/{checklist.length}</span>
          </div>
          <div className="px-5 pt-4">
            <div className="flex gap-1">
              {checklist.map((c, i) => <span key={i} className={`h-1 flex-1 rounded-full ${c.done ? "bg-signal" : "bg-paper-2"}`} />)}
            </div>
          </div>
          <ul className="px-2 py-3">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-center gap-3 rounded-[7px] px-3 py-2 text-[13px] transition hover:bg-paper">
                  <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${c.done ? "border-ink-950 bg-ink-950 text-white" : "border-line-strong"}`}>
                    {c.done && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className={c.done ? "text-muted line-through decoration-line-strong" : "text-ink-900"}>{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
