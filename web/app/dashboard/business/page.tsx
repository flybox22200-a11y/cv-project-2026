import { AlertCircle, CheckCircle2, ExternalLink, Plus, Trash2 } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { Field, PageHeader, Section } from "@/components/ui";
import { addService, deleteService, saveBusiness } from "./actions";

export default async function BusinessPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { error, saved } = await searchParams;
  const { supabase, business: b } = await getOwner();
  const { data: services } = b
    ? await supabase.from("services").select("*").eq("business_id", b.id).order("sort_order")
    : { data: [] };

  return (
    <div>
      <PageHeader
        eyebrow={b ? "Settings" : "Step 1 of 1"}
        title={b ? "Shop & site" : "Set up your shop"}
        description={b ? "Everything on your public site, plus how estimates are calculated." : "Tell us about your shop. You can change all of this later."}
        actions={
          <>
            {b?.published && (
              <a href={`/b/${b.slug}`} target="_blank" className="btn-ghost">View site <ExternalLink size={13} /></a>
            )}
            <button suppressHydrationWarning form="biz" className="btn">{b ? "Save changes" : "Create shop"}</button>
          </>
        }
      />

      <div className="mb-6 space-y-2">
        {error && <div className="notice notice-error"><AlertCircle size={15} className="mt-px shrink-0" />{error}</div>}
        {saved && <div className="notice notice-ok"><CheckCircle2 size={15} className="mt-px shrink-0" />Changes saved and published to your site.</div>}
      </div>

      <form id="biz" action={saveBusiness} className="panel px-6 py-8 sm:px-8">
        <Section title="Identity" description="How your shop appears on its site, in emails and to the assistant.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="name" label="Shop name" def={b?.name} required placeholder="Northside Collision" />
            <div>
              <label className="label" htmlFor="slug">Site address</label>
              <div className="flex h-9 items-stretch overflow-hidden rounded-[7px] border border-line-strong bg-surface focus-within:border-ink-900 focus-within:ring-[3px] focus-within:ring-ink-900/8">
                <span className="flex items-center border-r border-line bg-paper px-2.5 font-mono text-[12px] text-muted">/b/</span>
                <input suppressHydrationWarning id="slug" name="slug" defaultValue={b?.slug ?? ""} required pattern="[a-z0-9\-]{3,40}" placeholder="northside-collision"
                  className="min-w-0 flex-1 bg-transparent px-2.5 font-mono text-[13px] outline-none placeholder:text-ink-300" />
              </div>
              <p className="hint">Lowercase letters, numbers and dashes.</p>
            </div>
            <Field className="sm:col-span-2" name="tagline" label="Tagline" def={b?.tagline} placeholder="Honest collision repair since 2005" />
            <div className="sm:col-span-2">
              <label className="label" htmlFor="about">About</label>
              <textarea suppressHydrationWarning className="input min-h-28" id="about" name="about" defaultValue={b?.about ?? ""} placeholder="A short paragraph about your shop, experience and certifications." />
            </div>
          </div>
        </Section>

        <Section title="Contact" description="Shown on your site. Customer replies to estimate emails go to the contact email.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="phone" label="Phone" def={b?.phone} placeholder="+1 555 0100" />
            <Field name="email" label="Contact email" def={b?.email} type="email" placeholder="service@yourshop.com" />
            <Field name="address" label="Address" def={b?.address} />
            <Field name="opening_hours" label="Opening hours" def={b?.opening_hours} placeholder="Mon–Fri 8:00–18:00" />
          </div>
        </Section>

        <Section title="Branding" description="Your logo, header photo and accent colour on the public site and in emails.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Field name="logo" label="Logo" type="file" accept="image/*" />
              {b?.logo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.logo_url} alt="Current logo" className="mt-2 h-10 rounded border border-line bg-white object-contain p-1" />
              )}
            </div>
            <div>
              <Field name="hero" label="Header photo" type="file" accept="image/*" />
              {b?.hero_image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={b.hero_image_url} alt="Current header" className="mt-2 h-10 w-24 rounded border border-line object-cover" />
              )}
            </div>
            <div>
              <label className="label" htmlFor="brand_color">Accent colour</label>
              <input suppressHydrationWarning className="input w-24" id="brand_color" name="brand_color" type="color" defaultValue={b?.brand_color ?? "#e4572e"} />
            </div>
          </div>
        </Section>

        <Section
          title="Estimate rules"
          description="Severity is graded from how much of the photo each damaged area covers. Labour and tax are added to every estimate."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Field name="currency" label="Currency" def={b?.currency ?? "USD"} maxLength={3} required className="[&_input]:font-mono [&_input]:uppercase" />
            <Field name="labor_fee" label="Flat labour fee" def={b?.labor_fee ?? 0} type="number" step="0.01" min="0" className="[&_input]:font-mono" />
            <Field name="tax_rate" label="Tax rate (%)" def={b?.tax_rate ?? 0} type="number" step="0.01" min="0" className="[&_input]:font-mono" />
          </div>
          <div className="mt-5 rounded-[8px] border border-line bg-paper/60 p-4">
            <div className="eyebrow mb-3">Severity thresholds · % of photo area</div>
            <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_1.2fr]">
              <Field name="minor_max_pct" label="Minor below" def={b?.minor_max_pct ?? 2} type="number" step="0.1" min="0" className="[&_input]:font-mono" />
              <Field name="moderate_max_pct" label="Moderate below" def={b?.moderate_max_pct ?? 8} type="number" step="0.1" min="0" className="[&_input]:font-mono" />
              <div className="flex h-9 overflow-hidden rounded-[6px] font-mono text-[10.5px] tracking-[0.08em] uppercase">
                <span className="flex flex-1 items-center justify-center bg-sev-minor-bg text-sev-minor">Minor</span>
                <span className="flex flex-[1.4] items-center justify-center bg-sev-moderate-bg text-sev-moderate">Moderate</span>
                <span className="flex flex-[2] items-center justify-center bg-sev-severe-bg text-sev-severe">Severe</span>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Visibility" description="While unpublished, your site and assistant aren't visible to the public.">
          <label className="flex cursor-pointer items-start gap-3 rounded-[8px] border border-line p-4 transition hover:border-line-strong">
            <input suppressHydrationWarning type="checkbox" name="published" defaultChecked={b?.published ?? false} className="peer sr-only" />
            <span className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-line-strong transition peer-checked:bg-ink-950 after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
            <span>
              <span className="block text-[13.5px] font-medium text-ink-950">Published</span>
              <span className="block text-[12.5px] text-muted">Anyone with the link can view your site, chat with the assistant and request estimates.</span>
            </span>
          </label>
        </Section>
      </form>

      {b && (
        <div className="panel mt-6 px-6 py-8 sm:px-8">
          <Section title="Services" description="Listed on your site and known to the assistant.">
            {!!services?.length && (
              <ul className="mb-4 divide-y divide-line overflow-hidden rounded-[8px] border border-line">
                {services.map((s, i) => (
                  <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span className="num text-[11px] text-ink-400">{String(i + 1).padStart(2, "0")}</span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-ink-950">{s.title}</div>
                        {s.description && <div className="truncate text-[12.5px] text-muted">{s.description}</div>}
                      </div>
                    </div>
                    <form action={deleteService}>
                      <input suppressHydrationWarning type="hidden" name="id" value={s.id} />
                      <button suppressHydrationWarning className="btn-ghost btn-sm text-muted hover:text-sev-severe" aria-label={`Remove ${s.title}`}><Trash2 size={13} /></button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <form action={addService} className="grid gap-2 sm:grid-cols-[1fr_1.6fr_auto]">
              <input suppressHydrationWarning className="input" name="title" placeholder="Service, e.g. Paintless dent repair" required />
              <input suppressHydrationWarning className="input" name="description" placeholder="Short description (optional)" />
              <button suppressHydrationWarning className="btn-ghost"><Plus size={14} /> Add</button>
            </form>
          </Section>
        </div>
      )}
    </div>
  );
}
