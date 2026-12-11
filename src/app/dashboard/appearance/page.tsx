import { Suspense } from "react";
import { requireVendor } from "@/lib/supabase/server";
import AppearanceForm from "./AppearanceForm";
import { fromRow } from "./types";

async function AppearanceLoader() {
  const { supabase, vendorId } = await requireVendor();
  const { data } = await supabase.from("bot_settings").select("*").eq("vendor_id", vendorId).maybeSingle();
  return <AppearanceForm initial={fromRow(data)} />;
}

export default function AppearancePage() {
  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Appearance</h1>
        <p className="text-gray-500">Choose how the chatbot looks on your website.</p>
      </div>
      <Suspense fallback={<p className="text-gray-400">Loading…</p>}>
        <AppearanceLoader />
      </Suspense>
    </div>
  );
}
