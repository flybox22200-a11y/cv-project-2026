import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, LogOut } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";
import { Logo } from "@/components/ui";
import SidebarNav from "@/components/SidebarNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, business } = await getOwner();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[236px_1fr]">
      <aside className="sticky top-0 z-30 flex flex-col gap-4 bg-ink-950 px-3 py-3 lg:h-screen lg:gap-0 lg:py-4">
        <div className="flex items-center justify-between px-2 lg:mb-7">
          <Link href="/dashboard"><Logo inverted /></Link>
        </div>

        {business && (
          <div className="mb-5 hidden rounded-[8px] border border-white/[0.07] bg-white/[0.03] p-3 lg:block">
            <div className="flex items-center gap-2.5">
              {business.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={business.logo_url} alt="" className="h-8 w-8 rounded-[6px] bg-white object-contain p-0.5" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-[6px] text-[13px] font-semibold text-white" style={{ background: business.brand_color ?? "#e4572e" }}>
                  {business.name[0]}
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-white">{business.name}</div>
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-ink-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${business.published ? "bg-emerald-400" : "bg-ink-500"}`} />
                  {business.published ? "Live" : "Draft"} · /b/{business.slug}
                </div>
              </div>
            </div>
            {business.published && (
              <a href={`/b/${business.slug}`} target="_blank" className="mt-3 flex items-center justify-center gap-1.5 rounded-[6px] border border-white/10 py-1.5 text-[12px] font-medium text-ink-300 transition hover:border-white/20 hover:text-white">
                Open public site <ArrowUpRight size={13} />
              </a>
            )}
          </div>
        )}

        <div className="px-0 lg:px-3"><SidebarNav /></div>

        <div className="mt-auto hidden border-t border-white/[0.07] px-2 pt-4 lg:block">
          <div className="truncate text-[12px] text-ink-300">{user.email}</div>
          <form action={logout} className="mt-2">
            <button suppressHydrationWarning className="flex items-center gap-1.5 text-[12px] text-ink-400 transition hover:text-white">
              <LogOut size={13} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-[1120px]">{children}</div>
      </main>
    </div>
  );
}
