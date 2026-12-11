import { Suspense } from "react";
import { requireVendor } from "@/lib/supabase/server";
import CustomersTable, { type CustomerRow } from "./CustomersTable";

async function Loader() {
  const { supabase, vendorId } = await requireVendor();

  const { data: customers } = await supabase
    .from("chat_customers")
    .select("id,name,contact_type,contact,status,last_session_id,created_at,updated_at")
    .eq("vendor_id", vendorId)
    .order("updated_at", { ascending: false });

  const ids = (customers || []).map((c: any) => c.id);
  const { data: sessions } = ids.length
    ? await supabase
        .from("chat_sessions")
        .select("id,customer_id,session_id,created_at,last_seen_at")
        .eq("vendor_id", vendorId)
        .in("customer_id", ids)
        .order("last_seen_at", { ascending: false })
    : { data: [] as any[] };

  const sessionsByCustomer = new Map<string, any[]>();
  for (const s of sessions || []) {
    const key = s.customer_id as string;
    if (!sessionsByCustomer.has(key)) sessionsByCustomer.set(key, []);
    sessionsByCustomer.get(key)!.push(s);
  }

  const rows: CustomerRow[] = (customers || []).map((c: any) => ({
    ...c,
    sessions: sessionsByCustomer.get(c.id) || [],
  }));

  return <CustomersTable customers={rows} />;
}

export default function CustomersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-pioneer-heading">Customers</h1>
        <p className="text-muted-foreground">View chatbot users, sessions, and block/unblock contacts.</p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading...</p>}>
        <Loader />
      </Suspense>
    </div>
  );
}
