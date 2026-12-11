import { Suspense } from "react";
import { requireVendor } from "@/lib/supabase/server";
import ModelForm, { type AvailableModel } from "./ModelForm";

async function Loader() {
  const { supabase, vendorId } = await requireVendor();
  const [{ data: models }, { data: selected }] = await Promise.all([
    supabase
      .from("ai_models")
      .select("id,name,provider,model_id,sort_order,is_active")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("vendor_ai_models")
      .select("ai_model_id,sort_order")
      .eq("vendor_id", vendorId)
      .order("sort_order", { ascending: true }),
  ]);

  const selectedIds = ((selected as { ai_model_id: string }[] | null) || []).map((r) => r.ai_model_id);
  return <ModelForm models={(models as AvailableModel[]) || []} initialSelectedIds={selectedIds} />;
}

export default function ModelPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-pioneer-heading">AI Model</h1>
        <p className="text-muted-foreground">Select which AI model(s) your chatbot should use.</p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
        <Loader />
      </Suspense>
    </div>
  );
}
