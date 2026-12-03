import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, MessagesSquare, Search, Users } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { money } from "@/lib/constants";
import { Avatar, EmptyState, PageHeader, StatusChip } from "@/components/ui";
import AutoRefresh from "@/components/AutoRefresh";

type Sub = { id: string; car_make: string; car_model: string; car_year: number | null; status: string; created_at: string; quotes: { total: number; currency: string } | null };

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { supabase, business } = await getOwner();
  if (!business) redirect("/dashboard/business");

  let query = supabase
    .from("clients")
    .select("id, name, email, phone, created_at, submissions(id, car_make, car_model, car_year, status, created_at, quotes(total, currency))")
    .order("created_at", { ascending: false });
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%`);

  const [{ data: clients }, { data: anon }] = await Promise.all([
    query,
    supabase
      .from("chat_sessions")
      .select("id, created_at, last_message_at, chat_messages(count)")
      .is("client_id", null)
      .order("last_message_at", { ascending: false })
      .limit(50),
  ]);

  const subsOf = (c: { submissions: unknown }) =>
    [...((c.submissions as Sub[]) ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const busy = (clients ?? []).some((c) => subsOf(c).some((s) => s.status === "pending" || s.status === "processing"));
  const conversations = (anon ?? []).filter((s) => ((s.chat_messages as unknown as { count: number }[])[0]?.count ?? 0) > 0);

  return (
    <div>
      <AutoRefresh active={busy} />
      <PageHeader
        eyebrow="CRM"
        title="Clients"
        description="Everyone who requested an estimate, with their photos, findings, estimate and conversation."
        actions={
          <form className="relative">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-400" />
            <input suppressHydrationWarning name="q" defaultValue={q} placeholder="Search name or email" className="input w-64 pl-8" />
          </form>
        }
      />

      <div className="panel overflow-hidden">
        <div className="panel-head">
          <span className="panel-title">{term ? `Results for “${term}”` : "All clients"}</span>
          <span className="num text-[12px] text-muted">{clients?.length ?? 0}</span>
        </div>
        {clients?.length ? (
          <div className="overflow-x-auto">
            <table className="table min-w-[780px]">
              <thead>
                <tr><th>Client</th><th>Vehicle</th><th>Estimates</th><th>Status</th><th className="text-right">Latest estimate</th><th className="text-right">Activity</th><th className="w-8" /></tr>
              </thead>
              <tbody>
                {clients.map((c) => {
                  const subs = subsOf(c);
                  const s = subs[0];
                  return (
                    <tr key={c.id} className="group relative">
                      <td>
                        <Link href={`/dashboard/clients/${c.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                          <Avatar name={c.name} />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink-950">{c.name}</span>
                            <span className="block truncate text-[12px] text-muted">{c.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="text-ink-700">{s ? [s.car_year, s.car_make, s.car_model].filter(Boolean).join(" ") : "n/a"}</td>
                      <td className="num text-ink-700">{subs.length}</td>
                      <td><StatusChip status={s?.status} /></td>
                      <td className="num text-right font-medium">{s?.quotes ? money(s.quotes.total, s.quotes.currency) : <span className="font-normal text-ink-300">n/a</span>}</td>
                      <td className="num text-right text-[12px] text-muted">{ago(s?.created_at ?? c.created_at)}</td>
                      <td><ChevronRight size={15} className="text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-900" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<Users size={18} />} title={term ? "No matching clients" : "No clients yet"}>
            {term ? "Try a different name or email." : "Clients appear here as soon as someone submits the estimate form on your site."}
          </EmptyState>
        )}
      </div>

      <div className="panel mt-5 overflow-hidden">
        <div className="panel-head">
          <span className="panel-title">Open conversations</span>
          <span className="text-[12px] text-muted">Visitors who chatted but haven&apos;t requested an estimate</span>
        </div>
        {conversations.length ? (
          <ul className="divide-y divide-line">
            {conversations.map((s) => (
              <li key={s.id}>
                <Link href={`/dashboard/clients/chat-${s.id}`} className="group flex items-center justify-between gap-4 px-5 py-3 transition hover:bg-paper/50">
                  <span className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-line-strong text-ink-400"><MessagesSquare size={14} /></span>
                    <span>
                      <span className="block text-[13px] font-medium text-ink-900">Anonymous visitor</span>
                      <span className="num block text-[11.5px] text-muted">{s.id.slice(0, 8).toUpperCase()}</span>
                    </span>
                  </span>
                  <span className="flex items-center gap-5">
                    <span className="num text-[12px] text-muted">{(s.chat_messages as unknown as { count: number }[])[0]?.count} msgs</span>
                    <span className="num w-16 text-right text-[12px] text-muted">{ago(s.last_message_at)}</span>
                    <ChevronRight size={15} className="text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-ink-900" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-6 text-[13px] text-muted">No open conversations.</div>
        )}
      </div>
    </div>
  );
}
