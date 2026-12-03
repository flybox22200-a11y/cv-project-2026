"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, MessageSquare, X } from "lucide-react";
import { getChatSession, setChatSession } from "./chatSession";

type Msg = { role: "user" | "model"; content: string };

const SUGGESTIONS = ["How much will my repair cost?", "What are your opening hours?", "Do you work with insurers?"];

/** Turns "#quote-form" mentions into a link to the estimate form. */
function Linkify({ text, color }: { text: string; color: string }) {
  const parts = text.split(/(#quote-form)/g);
  return (
    <>
      {parts.map((p, i) =>
        p === "#quote-form" ? (
          <a key={i} href="#quote-form" className="font-medium underline underline-offset-2" style={{ textDecorationColor: color }}>estimate form</a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function ChatWidget({ slug, color, greeting, businessName }: { slug: string; color: string; greeting: string; businessName: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([{ role: "model", content: greeting }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function send(text: string) {
    text = text.trim();
    if (!text || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, sessionId: getChatSession(slug), message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "something went wrong");
      setChatSession(slug, data.sessionId);
      setMessages((m) => [...m, { role: "model", content: data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "model", content: `Sorry, ${(err as Error).message}. Please try again in a moment.` }]);
    } finally {
      setLoading(false);
    }
  }

  const showSuggestions = messages.length === 1 && !loading;

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open && (
        <div className="rise flex h-[min(580px,calc(100vh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[14px] bg-surface shadow-float">
          {/* Header */}
          <div className="relative flex items-center justify-between gap-3 bg-ink-950 px-4 py-3.5 text-white">
            <div className="absolute inset-x-0 bottom-0 h-[2px]" style={{ background: color }} />
            <div className="flex min-w-0 items-center gap-3">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold" style={{ background: color }}>
                {businessName[0]}
                <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-ink-950 bg-emerald-400" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-[13.5px] font-semibold">{businessName}</div>
                <div className="text-[11.5px] text-ink-400">Replies instantly · Estimates in ~1 min</div>
              </div>
            </div>
            <button suppressHydrationWarning onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-md p-1.5 text-ink-400 transition hover:bg-white/10 hover:text-white">
              <X size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-2.5 overflow-y-auto bg-paper/50 px-3.5 py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[84%] rounded-[14px] px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user" ? "rounded-br-[4px] text-white" : "rounded-bl-[4px] border border-line bg-surface text-ink-900 shadow-[0_1px_1px_rgba(0,0,0,0.03)]"
                  }`}
                  style={m.role === "user" ? { background: color } : undefined}
                >
                  <Linkify text={m.content} color={color} />
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex">
                <div className="flex items-center gap-1 rounded-[14px] rounded-bl-[4px] border border-line bg-surface px-3.5 py-3">
                  {[0, 150, 300].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-300" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              </div>
            )}
            {showSuggestions && (
              <div className="flex flex-col items-end gap-1.5 pt-2">
                {SUGGESTIONS.map((s) => (
                  <button suppressHydrationWarning key={s} onClick={() => send(s)}
                    className="rounded-full border border-line-strong bg-surface px-3 py-1.5 text-[12.5px] text-ink-700 transition hover:border-ink-400 hover:text-ink-950">
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-line bg-surface p-2.5">
            <div className="flex items-center gap-2 rounded-[10px] border border-line-strong bg-surface pr-1.5 pl-3 transition focus-within:border-ink-900">
              <input suppressHydrationWarning ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about repairs, hours, estimates…" maxLength={1000}
                className="h-10 min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-ink-400" />
              <button suppressHydrationWarning disabled={loading || !input.trim()} aria-label="Send"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] text-white transition disabled:opacity-30" style={{ background: color }}>
                <ArrowUp size={15} strokeWidth={2.5} />
              </button>
            </div>
          </form>
        </div>
      )}

      <button suppressHydrationWarning onClick={() => setOpen((o) => !o)} aria-label={open ? "Close chat" : "Open chat"}
        className="group flex h-14 items-center gap-2.5 rounded-full bg-ink-950 pr-5 pl-4 text-white shadow-float transition hover:-translate-y-0.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: color }}>
          {open ? <X size={16} /> : <MessageSquare size={15} />}
        </span>
        <span className="text-[13.5px] font-medium">{open ? "Close" : "Ask us anything"}</span>
      </button>
    </div>
  );
}
