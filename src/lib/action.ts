"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireVendor } from "@/lib/supabase/server";
import { clearVendorSession } from "@/lib/vendor-auth";
import { appearanceSchema } from "@/lib/validations/appearance";

export type ActionState = { error?: string; ok?: string };

const ok = (message: string): ActionState => ({ ok: message });
const fail = (message: string): ActionState => ({ error: message });

function getStr(formData: FormData, key: string, max = 5000) {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

const MAX_CHARS = 200_000;
const MAX_FILE_BYTES = 800_000;

const clean = (list: string[], max: number) =>
  list.map((s) => s.trim().slice(0, 300)).filter(Boolean).slice(0, max);

export async function saveAppearance(a: {
  botName: string;
  headerSubtitle: string;
  primaryColor: string;
  secondaryColor: string;
  colorMode: "solid" | "gradient";
  position: "left" | "right";
  welcomeMessages: string[];
  quickReplies: string[];
  teaserMessage: string;
  allowedDomains: string[];
  launcherIcon: "chat" | "bot";
  sendButtonColor: string;
  useBrandColorForSendButton: boolean;
  showCallIcon: boolean;
  supportPhone: string;
  brandIconUrl: string;
}): Promise<ActionState> {
  const { supabase, vendorId } = await requireVendor();

  const parsed = appearanceSchema.safeParse(a);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message || "Invalid appearance settings.");
  }
  const data = parsed.data;

  const sendColor = data.useBrandColorForSendButton ? data.primaryColor : data.sendButtonColor;

  const { error } = await supabase.from("bot_settings").upsert({
    vendor_id: vendorId,
    bot_name: data.botName,
    header_subtitle: data.headerSubtitle,
    primary_color: data.primaryColor,
    secondary_color: data.secondaryColor,
    color_mode: data.colorMode,
    position: data.position,
    welcome_messages: data.welcomeMessages,
    quick_replies: data.quickReplies,
    teaser_message: data.teaserMessage,
    allowed_domains: data.allowedDomains,
    launcher_icon: data.launcherIcon,
    send_button_color: sendColor,
    use_brand_color_for_send_button: data.useBrandColorForSendButton,
    show_call_icon: data.showCallIcon,
    support_phone: data.supportPhone,
    brand_icon_url: data.brandIconUrl,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(error.message);

  revalidatePath("/dashboard/appearance");
  revalidatePath("/dashboard/embed");
  return ok("Saved. Your chatbot will update automatically.");
}

export async function addDocument(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, vendorId } = await requireVendor();

  const file = formData.get("file");
  let title = getStr(formData, "title", 120);
  let content = getStr(formData, "content", MAX_CHARS + 1);
  let source: "upload" | "text" = "text";
  let fileName: string | null = null;

  if (file instanceof File && file.size > 0) {
    if (!/\.(md|txt)$/i.test(file.name)) {
      return fail("Only .md and .txt can be saved directly. For PDF/DOCX, use â€œConvert to Markdownâ€ first.");
    }
    if (file.size > MAX_FILE_BYTES) return fail("The file is larger than 800 KB.");
    content = (await file.text()).trim();
    fileName = file.name;
    source = "upload";
    if (!title) title = file.name.replace(/\.(md|txt)$/i, "").slice(0, 120);
  }

  if (!title) return fail("Add a title.");
  if (title.length > 120) return fail("Title is too long (max 120 characters).");
  if (!content) return fail("Add some text or choose a file.");
  if (content.length > MAX_CHARS) return fail(`The document is longer than ${MAX_CHARS.toLocaleString()} characters.`);

  const { error } = await supabase
    .from("training_documents")
    .insert({ vendor_id: vendorId, title, content, source, file_name: fileName });
  if (error) return fail(error.message);

  revalidatePath("/dashboard/documents");
  return ok(`"${title}" was added. The chatbot will use it within a minute.`);
}

export async function deleteDocument(formData: FormData) {
  const { supabase } = await requireVendor();
  await supabase.from("training_documents").delete().eq("id", getStr(formData, "id", 100));
  revalidatePath("/dashboard/documents");
}

export async function updateDocument(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireVendor();
  const id = getStr(formData, "id", 100);
  const title = getStr(formData, "title", 120);
  const content = getStr(formData, "content", MAX_CHARS + 1);

  if (!id) return fail("Missing document id.");
  if (!title) return fail("Add a title.");
  if (title.length > 120) return fail("Title is too long (max 120 characters).");
  if (!content) return fail("Add some content.");
  if (content.length > MAX_CHARS) return fail(`The document is longer than ${MAX_CHARS.toLocaleString()} characters.`);

  const { error } = await supabase
    .from("training_documents")
    .update({ title, content })
    .eq("id", id);
  if (error) return fail(error.message);

  revalidatePath("/dashboard/documents");
  return ok(`"${title}" was updated.`);
}

export async function signOut() {
  await clearVendorSession();
  redirect("/login");
}

export async function saveVendorModel(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { supabase, vendorId } = await requireVendor();
    const raw = formData.getAll("ai_model_ids").map((v) => String(v).trim()).filter(Boolean);
    const wantsDefault = raw.includes("default") || raw.length === 0;
    const ids = Array.from(new Set(raw.filter((v) => v !== "default")));

    for (const id of ids) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("Invalid model selection.");
    }

    if (ids.length > 0) {
      const { data: models, error: modelsError } = await supabase
        .from("ai_models")
        .select("id")
        .in("id", ids)
        .eq("is_active", true);
      if (modelsError) return fail(modelsError.message);
      const found = new Set((models || []).map((m: { id: string }) => m.id));
      if (found.size !== ids.length) return fail("One or more selected models are not available.");
    }

    const { error: delError } = await supabase.from("vendor_ai_models").delete().eq("vendor_id", vendorId);
    if (delError) return fail(delError.message);

    if (!wantsDefault && ids.length > 0) {
      const rows = ids.map((ai_model_id, index) => ({ vendor_id: vendorId, ai_model_id, sort_order: index }));
      const { error: insError } = await supabase.from("vendor_ai_models").insert(rows);
      if (insError) return fail(insError.message);
    }

    // Keep legacy column in sync (first selected model or null)
    await supabase.from("vendors").update({ ai_model_id: (!wantsDefault && ids[0]) || null, updated_at: new Date().toISOString() }).eq("id", vendorId);

    revalidatePath("/dashboard/model");
    return ok(!wantsDefault && ids.length > 0 ? "Models saved." : "Default model selection saved.");
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Failed to save model preference.");
  }
}

export async function setCustomerBlocked(formData: FormData) {
  const { supabase, vendorId } = await requireVendor();
  const id = String(formData.get("id") || "").trim();
  const blocked = String(formData.get("blocked")) === "true";
  if (!id) return;
  await supabase
    .from("chat_customers")
    .update({ status: blocked ? "blocked" : "active", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("vendor_id", vendorId);
  revalidatePath("/dashboard/customers");
}
