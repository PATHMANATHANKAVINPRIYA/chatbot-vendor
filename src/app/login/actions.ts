"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createVendorSession, verifyPassword } from "@/lib/vendor-auth";
import { vendorLoginSchema } from "@/lib/validations/auth";

export type LoginState = { error?: string };

export async function vendorLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = vendorLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid input." };
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  const supabase = createAdminClient();
  const { data: vendor, error } = await supabase
    .from("vendors")
    .select("id,email,password_hash,status,name")
    .eq("email", email)
    .maybeSingle();

  if (error || !vendor) return { error: "Invalid email or password." };

  const status = String(vendor.status || "").toLowerCase();
  if (status === "blocked") return { error: "Your account has been blocked. Please contact the administrator." };
  if (status === "inactive") return { error: "Your account is deactivated. Please contact the administrator." };

  const ok = verifyPassword(password, String(vendor.password_hash || ""));
  if (!ok) return { error: "Invalid email or password." };

  await createVendorSession({ id: String(vendor.id), email: String(vendor.email) });
  redirect("/dashboard/documents");
}
