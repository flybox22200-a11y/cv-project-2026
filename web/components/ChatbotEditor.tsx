"use client";

import { useState } from "react";
import { Lock, X } from "lucide-react";

export default function ChatbotEditor({
  greeting: initialGreeting, prompt: initialPrompt, shopName, color,
}: { greeting: string; prompt: string; shopName: string; color: string }) {
  const [greeting, setGreeting] = useState(initialGreeting);
  const [prompt, setPrompt] = useState(initialPrompt);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="panel">
        <div className="panel-head"><span className="panel-title">Behaviour</span></div>
        <div className="space-y-5 p-5">
          <div>
            <label className="label" htmlFor="greeting">Opening message</label>
            <input suppressHydrationWarning className="input" id="greeting" name="greeting" value={greeting} maxLength={300} onChange={(e) => setGreeting(e.target.value)} />
            <p className="hint">The first thing visitors see when they open the chat.</p>
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label className="label" htmlFor="system_prompt">Instructions</label>
              <span className="num text-[11px] text-muted">{prompt.length.toLocaleString()} / 8,000</span>
            </div>
            <textarea suppressHydrationWarning className="input min-h-[320px] font-mono text-[12.5px] leading-[1.7]" id="system_prompt" name="system_prompt"
              value={prompt} maxLength={8000} onChange={(e) => setPrompt(e.target.value)} />
            <p className="hint">Tone, what to emphasise, what to avoid. Write it as a brief to a new front-desk hire.</p>
          </div>
          <div className="rounded-[8px] border border-line bg-paper/60 p-4">
            <div className="mb-2 flex items-center gap-2 text-[12.5px] font-medium text-ink-900"><Lock size={13} /> Always applied</div>
            <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-muted">
              <li>· Knows your shop name, services, hours, address and phone from Shop &amp; site.</li>
              <li>· Directs anyone asking for a price to the estimate form on your page.</li>
              <li>· Never quotes or guesses prices in the chat.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Live preview */}
      <div className="lg:sticky lg:top-8 lg:self-start">
        <div className="eyebrow mb-2.5">Preview</div>
        <div className="grid-lines-light overflow-hidden rounded-[12px] border border-line bg-paper-2 p-4">
          <div className="overflow-hidden rounded-[12px] bg-surface shadow-float">
            <div className="flex items-center justify-between px-4 py-3 text-white" style={{ background: color }}>
              <div>
                <div className="text-[13px] font-semibold">{shopName}</div>
                <div className="flex items-center gap-1.5 text-[11px] text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />Typically replies instantly</div>
              </div>
              <X size={15} className="opacity-70" />
            </div>
            <div className="space-y-2 p-3.5 text-[13px]">
              <div className="max-w-[85%] rounded-[12px] rounded-tl-[4px] bg-paper px-3 py-2 text-ink-900">{greeting || "…"}</div>
              <div className="ml-auto max-w-[80%] rounded-[12px] rounded-tr-[4px] px-3 py-2 text-white" style={{ background: color }}>
                How much to fix a cracked bumper?
              </div>
              <div className="max-w-[85%] rounded-[12px] rounded-tl-[4px] bg-paper px-3 py-2 text-ink-900">
                Happy to help. Send us a photo through the <span className="font-medium underline">estimate form</span> and you&apos;ll have an itemised quote by email in about a minute.
              </div>
            </div>
            <div className="border-t border-line p-2.5">
              <div className="flex h-9 items-center rounded-[8px] border border-line px-3 text-[12.5px] text-ink-300">Write a message…</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
