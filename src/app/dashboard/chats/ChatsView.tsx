"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Customer = {
  id: string;
  name: string;
  contact_type: string;
  contact: string;
  last_session_id: string | null;
};

type Session = {
  id: string;
  customer_id: string;
  session_id: string;
  last_seen_at: string;
};

type Msg = {
  id: number | string;
  customer_id: string | null;
  session_id: string;
  role: "user" | "bot";
  message: string;
  source: string | null;
  created_at: string;
};

export default function ChatsView({
  customers,
  sessions,
  messages,
  selectedCustomerId,
  selectedSessionId,
}: {
  customers: Customer[];
  sessions: Session[];
  messages: Msg[];
  selectedCustomerId: string;
  selectedSessionId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    if (key === "customerId") params.delete("sessionId"); // reset session when customer changes
    router.push(`${pathname}?${params.toString()}`);
  }

  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) || null;
  const visibleSessions = selectedCustomerId ? sessions.filter((s) => s.customer_id === selectedCustomerId) : sessions;

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium">Customer</label>
          <select
            value={selectedCustomerId}
            onChange={(e) => setParam("customerId", e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
          >
            <option value="">All customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.contact})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Session</label>
          <select
            value={selectedSessionId}
            onChange={(e) => setParam("sessionId", e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
          >
            <option value="">All sessions</option>
            {visibleSessions.map((s) => (
              <option key={s.id} value={s.session_id}>
                {s.session_id.slice(0, 12)}... ({new Date(s.last_seen_at).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
          <div><span className="font-medium text-foreground">Customers:</span> {customers.length}</div>
          <div><span className="font-medium text-foreground">Sessions:</span> {visibleSessions.length}</div>
          <div><span className="font-medium text-foreground">Messages:</span> {messages.length}</div>
          {selectedCustomer && (
            <div className="mt-2 border-t border-border pt-2">
              <div className="font-medium text-foreground">{selectedCustomer.name}</div>
              <div>{selectedCustomer.contact} ({selectedCustomer.contact_type})</div>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-semibold">Conversation</h2>
          {selectedSessionId ? (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">Session ID:</span>
              <span className="rounded-md bg-muted px-2 py-1 font-mono text-foreground">{selectedSessionId}</span>
            </div>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              {selectedCustomer ? `All sessions for ${selectedCustomer.name}` : "All chats"}
            </p>
          )}
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">No messages found for this filter.</p>
          ) : (
            messages.map((m, i) => {
              const isUser = m.role === "user";
              const prev = messages[i - 1];
              const showSession = !selectedSessionId && m.session_id && prev?.session_id !== m.session_id;
              return (
                <div key={m.id}>
                  {showSession && (
                    <div className="mb-3 mt-2 flex items-center gap-2">
                      <div className="h-px flex-1 bg-border" />
                      <span className="rounded-md bg-muted px-2 py-1 font-mono text-[10px] text-muted-foreground">
                        Session: {m.session_id}
                      </span>
                      <div className="h-px flex-1 bg-border" />
                    </div>
                  )}
                  <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${isUser ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                      <div className="whitespace-pre-wrap break-words">{m.message}</div>
                      <div className={`mt-1 text-[10px] ${isUser ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                        {new Date(m.created_at).toLocaleString()}
                        {!isUser && m.source ? ` • ${m.source}` : ""}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
