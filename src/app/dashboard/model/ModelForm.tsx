"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveVendorModel } from "@/lib/action";
import type { ActionState } from "@/lib/action";
import { useToast } from "@/components/ui/toast";

export type AvailableModel = {
  id: string;
  name: string;
  provider: string;
  model_id: string;
  sort_order: number;
  is_active: boolean;
};

export default function ModelForm({
  models,
  initialSelectedIds,
}: {
  models: AvailableModel[];
  initialSelectedIds: string[];
}) {
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(saveVendorModel, {});
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialSelectedIds.filter((id) => models.some((m) => m.id === id))
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lastOk = useRef<string | undefined>(undefined);
  const lastError = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.ok && state.ok !== lastOk.current) {
      lastOk.current = state.ok;
      toast(state.ok, "success");
    }
    if (state.error && state.error !== lastError.current) {
      lastError.current = state.error;
      toast(state.error, "error");
    }
  }, [state, toast]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const selectedModels = useMemo(() => {
    const map = new Map(models.map((m) => [m.id, m]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean) as AvailableModel[];
  }, [models, selectedIds]);

  const label =
    selectedModels.length === 0
      ? "Default (auto by admin priority)"
      : selectedModels.length === 1
        ? selectedModels[0].name
        : `${selectedModels.length} models selected`;

  function toggle(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
      <div ref={rootRef} className="relative">
        <label className="mb-1 block text-sm font-medium">Select AI model(s)</label>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-input bg-background px-3 py-2 text-left text-sm text-foreground outline-none ring-ring focus:ring-2"
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span className={selectedModels.length === 0 ? "text-muted-foreground" : ""}>{label}</span>
          <span className="ml-3 text-muted-foreground">▾</span>
        </button>

        {open && (
          <div className="absolute z-20 mt-2 max-h-72 w-full overflow-auto rounded-lg border border-border bg-card p-2 shadow-lg">
            <label className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-muted">
              <input
                type="checkbox"
                checked={selectedIds.length === 0}
                onChange={() => setSelectedIds([])}
                className="mt-0.5"
              />
              <div>
                <div className="text-sm font-medium">Default (auto by admin priority)</div>
                <div className="text-xs text-muted-foreground">Use active models in admin sort order.</div>
              </div>
            </label>

            <div className="my-2 border-t border-border" />

            {models.length === 0 ? (
              <p className="px-2 py-2 text-sm text-muted-foreground">No active models available.</p>
            ) : (
              models.map((m) => {
                const checked = selectedIds.includes(m.id);
                return (
                  <label key={m.id} className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-muted">
                    <input type="checkbox" checked={checked} onChange={() => toggle(m.id)} className="mt-0.5" />
                    <div>
                      <div className="text-sm font-medium">{m.name}</div>
                      <div className="text-xs text-muted-foreground">{m.provider} - {m.model_id}</div>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        )}

        {/* Submit values */}
        {selectedIds.length === 0 ? (
          <input type="hidden" name="ai_model_ids" value="default" />
        ) : (
          selectedIds.map((id) => <input key={id} type="hidden" name="ai_model_ids" value={id} />)
        )}

        <p className="mt-2 text-xs text-muted-foreground">
          Select one or more models. If multiple are selected, the chatbot tries them in the order you selected.
        </p>
      </div>

      {selectedModels.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedModels.map((m, i) => (
            <span key={m.id} className="inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs">
              <span className="font-medium">{i + 1}. {m.name}</span>
              <button type="button" onClick={() => toggle(m.id)} className="text-muted-foreground hover:text-foreground" aria-label={`Remove ${m.name}`}>×</button>
            </span>
          ))}
        </div>
      )}

      {models.length === 0 && (
        <p className="text-sm text-amber-600">No active models are available yet. Ask admin to add models.</p>
      )}



      <button disabled={pending} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50">
        {pending ? "Saving..." : "Save model"}
      </button>
    </form>
  );
}
