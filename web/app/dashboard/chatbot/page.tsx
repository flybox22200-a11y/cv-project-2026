import { redirect } from "next/navigation";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { getOwner } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import ChatbotEditor from "@/components/ChatbotEditor";
import { saveChatbot } from "./actions";

export default async function ChatbotPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;
  const { supabase, business } = await getOwner();
  if (!business) redirect("/dashboard/business");
  const { data: s } = await supabase.from("chatbot_settings").select("*").eq("business_id", business.id).maybeSingle();

  return (
    <form action={saveChatbot}>
      <PageHeader
        eyebrow="Website assistant"
        title="Assistant"
        description="The assistant answers visitors on your site in your shop's voice and sends anyone who wants a price to the estimate form."
        actions={
          <>
            {business.published && <a href={`/b/${business.slug}`} target="_blank" className="btn-ghost">Try it live <ExternalLink size={13} /></a>}
            <button suppressHydrationWarning className="btn">Save assistant</button>
          </>
        }
      />
      {saved && <div className="notice notice-ok mb-5"><CheckCircle2 size={15} className="mt-px shrink-0" />Saved. The assistant on your site uses the new instructions right away.</div>}
      <ChatbotEditor greeting={s?.greeting ?? ""} prompt={s?.system_prompt ?? ""} shopName={business.name} color={business.brand_color ?? "#e4572e"} />
    </form>
  );
}
