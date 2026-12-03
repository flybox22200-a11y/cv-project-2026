import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertTriangle, ArrowLeft, Calendar, Car, Mail, MailCheck, MapPin, Phone, RotateCw } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { money } from "@/lib/constants";
import { Avatar, EmptyState, SeverityChip, StatusChip, shortId } from "@/components/ui";
import AutoRefresh from "@/components/AutoRefresh";
import { retrySubmission } from "../actions";

type Msg = { id: number; role: "user" | "model"; content: string; created_at: string };
type LineItem = { damage_type: string; severity: string; repair_label: string; price: number };
type Det = { id: string; damage_type: string; severity: string; confidence: number; area_pct: number };
type Quote = { line_items: LineItem[]; subtotal: number; labor_fee: number; tax: number; total: number; currency: string; ai_summary: string; email_sent_at: string | null };

const fmtDate = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function Transcript({ messages, name }: { messages: Msg[]; name: string }) {
  if (!messages.length) return <div className="px-5 py-6 text-[13px] text-muted">This client didn&apos;t use the chat.</div>;
  return (
    <div className="max-h-[520px] space-y-3 overflow-y-auto px-4 py-4">
      {messages.map((m) => (
        <div key={m.id} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
          <div className={`max-w-[88%] rounded-[12px] px-3 py-2 text-[12.5px] leading-relaxed whitespace-pre-wrap ${
            m.role === "user" ? "rounded-tr-[4px] bg-ink-950 text-white" : "rounded-tl-[4px] border border-line bg-paper/70 text-ink-900"}`}>
            {m.content}
          </div>
          <span className="num mt-1 px-1 text-[10px] text-ink-400">{m.role === "user" ? name : "Assistant"} · {new Date(m.created_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
        </div>
      ))}
    </div>
  );
}

export default async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, business } = await getOwner();
  if (!business) redirect("/dashboard/business");

  // ── Anonymous conversation ──
  if (id.startsWith("chat-")) {
    const { data: msgs } = await supabase.from("chat_messages").select("*").eq("session_id", id.slice(5)).order("created_at");
    return (
      <div className="max-w-3xl">
        <Link href="/dashboard/clients" className="mb-6 inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink-950"><ArrowLeft size={13} /> Clients</Link>
        <div className="eyebrow mb-2">Conversation {id.slice(5, 13).toUpperCase()}</div>
        <h1 className="page-title mb-6">Anonymous visitor</h1>
        <div className="panel"><Transcript messages={(msgs ?? []) as Msg[]} name="Visitor" /></div>
      </div>
    );
  }

  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!client) notFound();

  const { data: subs } = await supabase.from("submissions").select("*, detections(*), quotes(*)").eq("client_id", id).order("created_at", { ascending: false });

  const paths = (subs ?? []).flatMap((s) => [s.image_path, s.annotated_image_path].filter(Boolean)) as string[];
  const { data: signed } = paths.length ? await supabase.storage.from("car-photos").createSignedUrls(paths, 3600) : { data: [] };
  const url = (p?: string | null) => signed?.find((x) => x.path === p)?.signedUrl ?? undefined;

  const sessionIds = [...new Set((subs ?? []).map((s) => s.chat_session_id).filter(Boolean))];
  const { data: msgs } = sessionIds.length
    ? await supabase.from("chat_messages").select("*").in("session_id", sessionIds).order("created_at")
    : { data: [] };

  const busy = (subs ?? []).some((s) => s.status === "pending" || s.status === "processing");
  const lifetime = (subs ?? []).reduce((sum, s) => sum + Number((s.quotes as Quote | null)?.total ?? 0), 0);

  return (
    <div>
      <AutoRefresh active={busy} />
      <Link href="/dashboard/clients" className="mb-6 inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink-950"><ArrowLeft size={13} /> Clients</Link>

      {/* Header */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-5 border-b border-line pb-7">
        <div className="flex items-center gap-4">
          <Avatar name={client.name} size={52} />
          <div>
            <div className="eyebrow mb-1">Client · {shortId(client.id)}</div>
            <h1 className="page-title">{client.name}</h1>
          </div>
        </div>
        <div className="flex gap-8">
          <div><div className="eyebrow">Estimates</div><div className="num mt-1 text-[20px] font-medium">{subs?.length ?? 0}</div></div>
          <div><div className="eyebrow">Quoted value</div><div className="num mt-1 text-[20px] font-medium">{money(lifetime, business.currency)}</div></div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_330px]">
        {/* Estimates */}
        <div className="min-w-0 space-y-6">
          {!subs?.length && <div className="panel"><EmptyState title="No estimates">This client hasn&apos;t submitted a photo yet.</EmptyState></div>}
          {subs?.map((s) => {
            const q = s.quotes as Quote | null;
            const dets = ((s.detections ?? []) as Det[]).sort((a, b) => b.area_pct - a.area_pct);
            const vehicle = [s.car_year, s.car_make, s.car_model].filter(Boolean).join(" ");
            return (
              <article key={s.id} className="panel overflow-hidden">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="num rounded-[5px] bg-ink-950 px-2 py-1 text-[11px] text-white">EST-{shortId(s.id).slice(0, 6)}</span>
                    <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-950"><Car size={14} className="text-ink-400" />{vehicle}</span>
                    <StatusChip status={s.status} />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="num text-[11.5px] text-muted">{fmtDate(s.created_at)}</span>
                    {(s.status === "failed" || s.status === "completed") && (
                      <form action={retrySubmission}>
                        <input suppressHydrationWarning type="hidden" name="id" value={s.id} />
                        <button suppressHydrationWarning className="btn-ghost btn-sm"><RotateCw size={12} /> Re-run &amp; resend</button>
                      </form>
                    )}
                  </div>
                </header>

                {s.error && (
                  <div className={`notice mx-5 mt-4 ${s.status === "failed" ? "notice-error" : "notice-warn"}`}>
                    <AlertTriangle size={15} className="mt-px shrink-0" /><span className="min-w-0 break-words">{s.error}</span>
                  </div>
                )}

                {/* Photos */}
                <div className="grid gap-3 p-5 md:grid-cols-[1.5fr_1fr]">
                  {[["Detections", s.annotated_image_path], ["Original", s.image_path]].map(([label, p]) => (
                    <figure key={label} className="min-w-0">
                      <figcaption className="eyebrow mb-1.5">{label}</figcaption>
                      {url(p) ? (
                        <a href={url(p)} target="_blank" className="reg-marks block overflow-hidden rounded-[6px] border border-line bg-paper">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url(p)} alt={`${label} photo`} className="block h-auto w-full transition duration-300 hover:scale-[1.015]" />
                        </a>
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center rounded-[6px] border border-dashed border-line-strong bg-paper text-[12px] text-muted">
                          {s.status === "completed" || s.status === "failed" ? "Not available" : "Processing…"}
                        </div>
                      )}
                    </figure>
                  ))}
                </div>

                {/* Findings */}
                {!!dets.length && (
                  <div className="border-t border-line">
                    <div className="px-5 pt-4 pb-2"><span className="eyebrow">Findings · {dets.length}</span></div>
                    <div className="overflow-x-auto">
                      <table className="table">
                        <thead><tr><th>Damage</th><th>Severity</th><th className="text-right">Coverage</th><th>Confidence</th></tr></thead>
                        <tbody>
                          {dets.map((d) => (
                            <tr key={d.id}>
                              <td className="font-medium capitalize">{d.damage_type}</td>
                              <td><SeverityChip severity={d.severity} /></td>
                              <td className="num text-right text-[12.5px]">{Number(d.area_pct).toFixed(1)}%</td>
                              <td>
                                <div className="flex items-center gap-2.5">
                                  <span className="h-1 w-20 overflow-hidden rounded-full bg-paper-2"><span className="block h-full bg-ink-900" style={{ width: `${d.confidence * 100}%` }} /></span>
                                  <span className="num text-[11.5px] text-muted">{Math.round(d.confidence * 100)}%</span>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Assessment + estimate */}
                {q && (
                  <div className="grid border-t border-line md:grid-cols-2">
                    <div className="border-b border-line p-5 md:border-r md:border-b-0">
                      <div className="eyebrow mb-3">Written assessment</div>
                      <ul className="space-y-1.5">
                        {(q.ai_summary || "").split("\n").filter((l) => l.trim()).map((line, i) => (
                          <li key={i} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-800">
                            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-signal" />{line}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="eyebrow">Estimate</span>
                        {q.email_sent_at ? (
                          <span className="flex items-center gap-1.5 text-[11.5px] text-sev-minor"><MailCheck size={13} /> Sent {fmtDate(q.email_sent_at)}</span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[11.5px] text-sev-moderate"><Mail size={13} /> Not emailed</span>
                        )}
                      </div>
                      <table className="w-full text-[12.5px]">
                        <tbody>
                          {q.line_items.map((li, i) => (
                            <tr key={i} className="border-b border-dashed border-line">
                              <td className="py-2 pr-3">
                                <div className="text-ink-900">{li.repair_label}</div>
                                <div className="text-[11px] capitalize text-muted">{li.damage_type} · {li.severity}</div>
                              </td>
                              <td className="num py-2 text-right align-top">{money(li.price, q.currency)}</td>
                            </tr>
                          ))}
                          <tr><td className="pt-3 text-muted">Subtotal</td><td className="num pt-3 text-right">{money(q.subtotal, q.currency)}</td></tr>
                          <tr><td className="py-0.5 text-muted">Labour</td><td className="num text-right">{money(q.labor_fee, q.currency)}</td></tr>
                          <tr><td className="py-0.5 text-muted">Tax</td><td className="num text-right">{money(q.tax, q.currency)}</td></tr>
                        </tbody>
                      </table>
                      <div className="mt-3 flex items-baseline justify-between border-t-2 border-ink-950 pt-3">
                        <span className="text-[13px] font-semibold">Total</span>
                        <span className="num text-[20px] font-medium tracking-tight">{money(q.total, q.currency)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 xl:sticky xl:top-8 xl:self-start">
          <div className="panel">
            <div className="panel-head"><span className="panel-title">Contact</span></div>
            <dl className="space-y-3 px-5 py-4 text-[13px]">
              <div className="flex items-start gap-3"><Mail size={14} className="mt-0.5 text-ink-400" /><a href={`mailto:${client.email}`} className="break-all text-ink-900 hover:underline">{client.email}</a></div>
              {client.phone && <div className="flex items-start gap-3"><Phone size={14} className="mt-0.5 text-ink-400" /><a href={`tel:${client.phone}`} className="text-ink-900 hover:underline">{client.phone}</a></div>}
              {client.address && <div className="flex items-start gap-3"><MapPin size={14} className="mt-0.5 text-ink-400" /><span className="text-ink-900">{client.address}</span></div>}
              <div className="flex items-start gap-3"><Calendar size={14} className="mt-0.5 text-ink-400" /><span className="text-muted">Client since {new Date(client.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span></div>
            </dl>
          </div>
          <div className="panel">
            <div className="panel-head"><span className="panel-title">Conversation</span><span className="num text-[11.5px] text-muted">{msgs?.length ?? 0} msgs</span></div>
            <Transcript messages={(msgs ?? []) as Msg[]} name={client.name.split(" ")[0]} />
          </div>
        </aside>
      </div>
    </div>
  );
}
