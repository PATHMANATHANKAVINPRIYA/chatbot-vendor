import { Suspense } from "react";
import { requireVendor } from "@/lib/supabase/server";
import ChatsView from "./ChatsView";

type SP = { customerId?: string; sessionId?: string };

async function Loader({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, vendorId } = await requireVendor();

  const { data: customers } = await supabase
    .from("chat_customers")
    .select("id,name,contact_type,contact,last_session_id,updated_at")
    .eq("vendor_id", vendorId)
    .order("updated_at", { ascending: false });

  const selectedCustomerId = typeof sp.customerId === "string" ? sp.customerId : "";
  const selectedSessionId = typeof sp.sessionId === "string" ? sp.sessionId : "";

  let sessionsQuery = supabase
    .from("chat_sessions")
    .select("id,customer_id,session_id,last_seen_at,created_at")
    .eq("vendor_id", vendorId)
    .order("last_seen_at", { ascending: false })
    .limit(100);
  if (selectedCustomerId) sessionsQuery = sessionsQuery.eq("customer_id", selectedCustomerId);
  const { data: sessions } = await sessionsQuery;

  let messagesQuery = supabase
    .from("chat_messages")
    .select("id,customer_id,session_id,role,message,source,created_at")
    .eq("vendor_id", vendorId)
    .order("created_at", { ascending: true })
    .limit(300);
  if (selectedCustomerId) messagesQuery = messagesQuery.eq("customer_id", selectedCustomerId);
  if (selectedSessionId) messagesQuery = messagesQuery.eq("session_id", selectedSessionId);
  const { data: messages } = await messagesQuery;

  return (
    <ChatsView
      customers={(customers as any[]) || []}
      sessions={(sessions as any[]) || []}
      messages={(messages as any[]) || []}
      selectedCustomerId={selectedCustomerId}
      selectedSessionId={selectedSessionId}
    />
  );
}

export default function ChatsPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-pioneer-heading">Chats</h1>
        <p className="text-muted-foreground">View customer chat conversations.</p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading chats...</p>}>
        <Loader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
