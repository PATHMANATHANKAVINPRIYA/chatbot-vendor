import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient } from "./admin";
import { getVendorSession } from "@/lib/vendor-auth";

export async function requireVendor() {
  const session = await getVendorSession();
  if (!session?.vid) redirect("/login");

  const supabase = createAdminClient();
  const { data: vendor } = await supabase
    .from("vendors")
    .select("id,email,status,name,ai_model_id")
    .eq("id", session.vid)
    .maybeSingle();

  if (!vendor) {
    redirect("/auth/signout");
  }

  const status = (vendor.status || "active").toLowerCase();
  if (status === "blocked") {
    redirect("/auth/signout?reason=blocked");
  }
  if (status === "inactive") {
    redirect("/auth/signout?reason=inactive");
  }

  return {
    supabase,
    vendorId: vendor.id as string,
    email: (vendor.email as string) || session.email,
    status,
    aiModelId: (vendor.ai_model_id as string | null) ?? null,
  };
}

