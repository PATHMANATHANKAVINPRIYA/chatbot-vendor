import { Suspense } from "react";
import { requireVendor } from "@/lib/supabase/server";
import EmbedCodeCard from "./EmbedCodeCard";

async function EmbedLoader() {
  const { vendorId } = await requireVendor();
  return (
    <EmbedCodeCard
      vendorId={vendorId}
      widgetUrl={process.env.NEXT_PUBLIC_WIDGET_URL ?? "http://localhost:3002"}
    />
  );
}

export default function EmbedPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-pioneer-heading">Embed code</h1>
        <p className="text-muted-foreground">Add your website domain and copy the script to install the chatbot.</p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
        <EmbedLoader />
      </Suspense>
    </div>
  );
}
