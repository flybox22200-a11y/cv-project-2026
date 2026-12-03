"use client";

import { useRef, useState } from "react";
import { AlertCircle, ArrowRight, Check, ImagePlus, Loader2, RefreshCw } from "lucide-react";
import { getChatSession } from "./chatSession";

const MAX = 10_000_000;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

function F({ id, label, optional, children }: { id: string; label: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="label flex justify-between" htmlFor={id}>{label}{optional && <span className="font-normal text-ink-400">Optional</span>}</label>
      {children}
    </div>
  );
}

export default function QuoteForm({ slug, color }: { slug: string; color: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [email, setEmail] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function pick(f: File | undefined | null) {
    setError("");
    if (!f) return;
    if (!TYPES.includes(f.type)) return setError("Please choose a JPG, PNG or WebP photo.");
    if (f.size > MAX) return setError("That photo is over 10 MB. Please choose a smaller one.");
    setFile(f);
    setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(f); });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!file) return setError("Please add a photo of the damage.");
    const form = new FormData(e.currentTarget);
    form.set("photo", file);
    form.set("slug", slug);
    const session = getChatSession(slug);
    if (session) form.set("chat_session_id", session);
    setEmail(String(form.get("email") ?? ""));
    setState("sending");
    try {
      const res = await fetch("/api/submit", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setState("done");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="rise panel overflow-hidden">
        <div className="h-1" style={{ background: color }} />
        <div className="p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-full text-white" style={{ background: color }}><Check size={20} strokeWidth={2.5} /></span>
          <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.02em]">Photo received</h3>
          <p className="mt-1.5 text-[14px] text-ink-600">Your estimate is on its way to <span className="font-medium text-ink-950">{email}</span>.</p>
          <ol className="mt-7 space-y-0 border-l border-line pl-5">
            {[
              ["Photo uploaded", true],
              ["Damage inspected and graded", false],
              ["Estimate emailed to you", false],
            ].map(([t, done], i) => (
              <li key={i} className="relative pb-4 last:pb-0">
                <span className={`absolute top-1 -left-[25px] h-2.5 w-2.5 rounded-full border-2 border-surface ${done ? "" : "animate-pulse bg-line-strong"}`} style={done ? { background: color } : undefined} />
                <span className={`text-[13.5px] ${done ? "text-ink-950" : "text-muted"}`}>{t as string}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-[12.5px] text-muted">Can&apos;t find it? Check your spam folder, or call the shop.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="panel overflow-hidden shadow-lift">
      {/* Photo */}
      <div className="border-b border-line p-6">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-[14px] font-semibold tracking-[-0.01em]">Photo of the damage</span>
          <span className="num text-[11px] text-muted">JPG · PNG · WebP, up to 10 MB</span>
        </div>
        <input suppressHydrationWarning ref={inputRef} type="file" accept={TYPES.join(",")} className="sr-only" id="photo" onChange={(e) => pick(e.target.files?.[0])} />
        {preview ? (
          <div className="reg-marks relative overflow-hidden rounded-[8px] border border-line bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Selected damage photo" className="max-h-72 w-full object-contain" />
            <div className="flex items-center justify-between border-t border-line bg-surface px-3 py-2">
              <span className="num truncate text-[11.5px] text-muted">{file?.name} · {((file?.size ?? 0) / 1e6).toFixed(1)} MB</span>
              <button suppressHydrationWarning type="button" onClick={() => inputRef.current?.click()} className="btn-ghost btn-sm"><RefreshCw size={12} /> Replace</button>
            </div>
          </div>
        ) : (
          <label
            htmlFor="photo"
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-[8px] border-[1.5px] border-dashed px-6 py-10 text-center transition ${drag ? "bg-paper" : "border-line-strong hover:border-ink-400 hover:bg-paper/60"}`}
            style={drag ? { borderColor: color } : undefined}
          >
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-600 shadow-[0_1px_2px_rgba(0,0,0,0.05)]"><ImagePlus size={19} /></span>
            <span className="text-[13.5px] font-medium text-ink-950">Drop a photo here, or <span className="underline underline-offset-4" style={{ textDecorationColor: color }}>browse</span></span>
            <span className="mt-1 text-[12px] text-muted">Stand 1–2 metres back so the whole damaged area is in frame.</span>
          </label>
        )}
      </div>

      {/* Details */}
      <div className="grid gap-x-4 gap-y-4 p-6 sm:grid-cols-2">
        <div className="eyebrow sm:col-span-2">Your details</div>
        <F id="name" label="Full name"><input suppressHydrationWarning className="input" id="name" name="name" required maxLength={100} autoComplete="name" /></F>
        <F id="email" label="Email"><input suppressHydrationWarning className="input" id="email" name="email" type="email" required autoComplete="email" /></F>
        <F id="phone" label="Phone" optional><input suppressHydrationWarning className="input" id="phone" name="phone" type="tel" autoComplete="tel" /></F>
        <F id="address" label="Address"><input suppressHydrationWarning className="input" id="address" name="address" required maxLength={300} autoComplete="street-address" /></F>

        <div className="eyebrow mt-3 sm:col-span-2">Vehicle</div>
        <F id="car_make" label="Make"><input suppressHydrationWarning className="input" id="car_make" name="car_make" required placeholder="Toyota" maxLength={50} /></F>
        <div className="grid grid-cols-[1.6fr_1fr] gap-3">
          <F id="car_model" label="Model"><input suppressHydrationWarning className="input" id="car_model" name="car_model" required placeholder="Corolla" maxLength={50} /></F>
          <F id="car_year" label="Year" optional><input suppressHydrationWarning className="input num" id="car_year" name="car_year" type="number" min="1950" max="2100" placeholder="2019" /></F>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-paper/60 px-6 py-4">
        {error ? (
          <span className="flex items-center gap-2 text-[13px] text-sev-severe"><AlertCircle size={14} />{error}</span>
        ) : (
          <span className="text-[12px] text-muted">Free, no obligation. We only use your details for this estimate.</span>
        )}
        <button suppressHydrationWarning disabled={state === "sending"} className="inline-flex h-10 items-center gap-2 rounded-[7px] px-5 text-[13.5px] font-medium text-white transition hover:brightness-110 disabled:opacity-60" style={{ background: color }}>
          {state === "sending" ? <><Loader2 size={15} className="animate-spin" /> Uploading…</> : <>Get my estimate <ArrowRight size={15} /></>}
        </button>
      </div>
    </form>
  );
}
