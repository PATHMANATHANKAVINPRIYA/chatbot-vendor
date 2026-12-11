"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setCustomerBlocked } from "@/lib/action";
import { useToast } from "@/components/ui/toast";
import { StatusBadge } from "@/components/ui/status-badge";

export type SessionRow = {
  id: string;
  customer_id: string;
  session_id: string;
  created_at: string;
  last_seen_at: string;
};

export type CustomerRow = {
  id: string;
  name: string;
  contact_type: "email" | "phone";
  contact: string;
  status: "active" | "blocked";
  last_session_id: string | null;
  created_at: string;
  updated_at: string;
  sessions: SessionRow[];
};

export default function CustomersTable({ customers }: { customers: CustomerRow[] }) {
  const { toast } = useToast();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);

  function toggleBlock(c: CustomerRow) {
    const fd = new FormData();
    fd.append("id", c.id);
    fd.append("blocked", String(c.status !== "blocked"));
    startTransition(async () => {
      try {
        await setCustomerBlocked(fd);
        toast(c.status === "blocked" ? "Customer unblocked." : "Customer blocked.", "success");
        router.refresh();
      } catch {
        toast("Action failed.", "error");
      }
    });
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Last session</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Last seen</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const isOpen = openId === c.id;
              return (
                <FragmentRow key={c.id}>
                  <tr className="border-b border-border align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium">{c.name}</div>
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : c.id)}
                        className="mt-1 text-xs text-primary hover:underline"
                      >
                        {isOpen ? "Hide sessions" : `View sessions (${c.sessions.length})`}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      <div>{c.contact}</div>
                      <div className="text-xs uppercase">{c.contact_type}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{c.last_session_id || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(c.updated_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        disabled={isPending}
                        onClick={() => toggleBlock(c)}
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${c.status === "blocked" ? "border-border hover:bg-muted" : "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30"}`}
                      >
                        {c.status === "blocked" ? "Unblock" : "Block"}
                      </button>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="border-b border-border bg-muted/20">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="text-xs font-medium text-muted-foreground mb-2">All sessions (old sessions hidden from user chat, visible to vendor)</div>
                        {c.sessions.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No sessions recorded.</p>
                        ) : (
                          <div className="space-y-2">
                            {c.sessions.map((s) => (
                              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2">
                                <div className="font-mono text-xs text-foreground">{s.session_id}</div>
                                <div className="text-xs text-muted-foreground">
                                  Last seen: {new Date(s.last_seen_at).toLocaleString()}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </FragmentRow>
              );
            })}
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No customers yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
