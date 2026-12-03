import Link from "next/link";
import { AlertCircle, ArrowRight, Info } from "lucide-react";
import { Logo } from "./ui";

export default function AuthForm({
  mode,
  action,
  error,
  message,
}: {
  mode: "login" | "signup";
  action: (form: FormData) => Promise<void>;
  error?: string;
  message?: string;
}) {
  const isLogin = mode === "login";
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <Link href="/" className="w-fit"><Logo /></Link>
        <div className="flex flex-1 items-center">
          <form action={action} className="rise mx-auto w-full max-w-[360px] py-12">
            <div className="eyebrow mb-3">{isLogin ? "Shop console" : "New shop"}</div>
            <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-ink-950">
              {isLogin ? "Sign in to QuoteLens" : "Create your shop account"}
            </h1>
            <p className="mt-2 text-[13.5px] text-muted">
              {isLogin ? "Manage your site, rate card and incoming estimates." : "You'll set up your site and rate card next."}
            </p>

            <div className="mt-7 space-y-3">
              {error && <div className="notice notice-error"><AlertCircle size={15} className="mt-px shrink-0" />{error}</div>}
              {message && <div className="notice notice-ok"><Info size={15} className="mt-px shrink-0" />{message}</div>}
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="label" htmlFor="email">Work email</label>
                <input suppressHydrationWarning className="input h-10" id="email" name="email" type="email" required autoComplete="email" placeholder="you@yourshop.com" />
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <label className="label" htmlFor="password">Password</label>
                  {!isLogin && <span className="text-[11.5px] text-muted">6+ characters</span>}
                </div>
                <input suppressHydrationWarning className="input h-10" id="password" name="password" type="password" required minLength={6}
                  autoComplete={isLogin ? "current-password" : "new-password"} />
              </div>
              <button suppressHydrationWarning className="btn h-10 w-full">
                {isLogin ? "Sign in" : "Create account"} <ArrowRight size={15} />
              </button>
            </div>

            <p className="mt-6 text-center text-[13px] text-muted">
              {isLogin ? "New to QuoteLens? " : "Already have an account? "}
              <Link className="font-medium text-ink-950 underline decoration-line-strong underline-offset-4 hover:decoration-ink-950" href={isLogin ? "/signup" : "/login"}>
                {isLogin ? "Create a shop" : "Sign in"}
              </Link>
            </p>
          </form>
        </div>
        <div className="font-mono text-[11px] text-ink-400">© {new Date().getFullYear()} QuoteLens</div>
      </div>

      {/* Brand panel */}
      <aside className="grid-lines relative hidden overflow-hidden bg-ink-950 lg:block">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_60%_45%,rgba(228,87,46,0.12),transparent_70%)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="font-mono text-[11px] tracking-[0.14em] text-ink-400 uppercase">Inspection log</div>
          <div className="mx-auto w-full max-w-md">
            <div className="reg-marks rounded-[6px] border border-white/10 bg-ink-900/80 p-5 backdrop-blur">
              {[
                ["Glass shatter", "severe", "Windshield, driver side"],
                ["Dent", "moderate", "Front fender, left"],
                ["Scratch", "minor", "Rear bumper, centre"],
              ].map(([t, s, loc], i) => (
                <div key={i} className="flex items-center justify-between border-b border-white/10 py-3 last:border-b-0">
                  <div>
                    <div className="text-[13.5px] font-medium">{t}</div>
                    <div className="text-[12px] text-ink-400">{loc}</div>
                  </div>
                  <span className={`font-mono text-[10.5px] tracking-[0.1em] uppercase ${s === "severe" ? "text-signal" : s === "moderate" ? "text-amber-400" : "text-emerald-400"}`}>{s}</span>
                </div>
              ))}
            </div>
            <p className="mt-8 text-[22px] leading-snug font-medium tracking-[-0.02em]">
              Customers send a photo at 11pm. The itemised estimate is in their inbox at 11:01.
            </p>
          </div>
          <div className="flex gap-8 font-mono text-[11px] text-ink-400">
            <span><span className="text-white">6</span> damage classes</span>
            <span><span className="text-white">3</span> severity grades</span>
            <span><span className="text-white">&lt;60s</span> turnaround</span>
          </div>
        </div>
      </aside>
    </main>
  );
}
