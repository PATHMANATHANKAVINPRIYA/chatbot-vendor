"use client";
import { useState } from "react";
import { saveAppearance } from "@/lib/action";
import { DEFAULT_APPEARANCE, type Appearance } from "./types";
import { useToast } from "@/components/ui/toast";
import { appearanceSchema } from "@/lib/validations/appearance";

type Tab = "content" | "brand" | "domains";

export default function AppearanceForm({ initial }: { initial: Appearance }) {
  const { toast } = useToast();
  const [a, setA] = useState(initial);
  const [pending, setPending] = useState(false);
  const [tab, setTab] = useState<Tab>("content");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof Appearance>(k: K, v: Appearance[K]) => {
    setError(null);
    setFieldErrors((prev) => {
      if (!prev[k as string]) return prev;
      const next = { ...prev };
      delete next[k as string];
      return next;
    });
    setA((p) => ({ ...p, [k]: v }));
  };
  const setList = (key: "welcomeMessages" | "quickReplies" | "allowedDomains", i: number, v: string) =>
    set(key, a[key].map((x, idx) => (idx === i ? v : x)) as Appearance[typeof key]);
  const addItem = (key: "welcomeMessages" | "quickReplies" | "allowedDomains", max: number) =>
    a[key].length < max && set(key, [...a[key], ""] as Appearance[typeof key]);
  const removeItem = (key: "welcomeMessages" | "quickReplies" | "allowedDomains", i: number) =>
    set(key, a[key].filter((_, idx) => idx !== i) as Appearance[typeof key]);

  const save = async () => {
    setError(null);
    setFieldErrors({});

    const parsed = appearanceSchema.safeParse(a);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      const firstKey = Object.keys(next)[0] || "";
      if (firstKey.startsWith("allowedDomains")) setTab("domains");
      else if (["primaryColor","secondaryColor","sendButtonColor","brandIconUrl","supportPhone","launcherIcon","colorMode"].includes(firstKey)) setTab("brand");
      else setTab("content");
      return;
    }

    setPending(true);
    const res = await saveAppearance(parsed.data);
    setPending(false);
    if (res?.error) {
      setError(res.error);
    } else {
      toast(res?.ok || "Saved.", "success");
    }
  };

  const input = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2";
  const ferr = (key: string) => fieldErrors[key] ? <p className="mt-1 text-xs text-red-600">{fieldErrors[key]}</p> : null;
  const headerBg = a.colorMode === "gradient"
    ? `linear-gradient(135deg, ${a.primaryColor}, ${a.secondaryColor})`
    : a.primaryColor;

  const tabs: { id: Tab; label: string }[] = [
    { id: "content", label: "Content" },
    { id: "brand", label: "Brand & Theme" },
    { id: "domains", label: "Domain Access" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-5 rounded-xl border border-border bg-card p-6 text-card-foreground">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-semibold">Chatbot settings</h2>
          </div>

          <div className="flex flex-wrap gap-2 border-b border-border pb-3">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "content" && (
            <div className="space-y-5">
              <label className="block space-y-1">
                <span className="text-sm font-medium">Bot name</span>
                <input className={input} value={a.botName} onChange={(e) => set("botName", e.target.value)} />
                {ferr("botName")}
              </label>

              <label className="block space-y-1">
                <span className="text-sm font-medium">Header subtitle</span>
                <input className={input} value={a.headerSubtitle} onChange={(e) => set("headerSubtitle", e.target.value)} />
              </label>

              <div className="space-y-1">
                <span className="text-sm font-medium">Position</span>
                <div className="flex gap-4 text-sm">
                  {(["right", "left"] as const).map((p) => (
                    <label key={p} className="flex items-center gap-2">
                      <input type="radio" checked={a.position === p} onChange={() => set("position", p)} />
                      {p === "right" ? "Bottom right" : "Bottom left"}
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Welcome messages</span>
                  <button type="button" onClick={() => addItem("welcomeMessages", 5)} className="text-sm text-primary hover:underline">+ Add</button>
                </div>
                {a.welcomeMessages.map((m, i) => (
                  <div key={i} className="flex gap-2">
                    <input className={input} value={m} onChange={(e) => setList("welcomeMessages", i, e.target.value)} />
                    {a.welcomeMessages.length > 1 && <button type="button" onClick={() => removeItem("welcomeMessages", i)} className="text-muted-foreground hover:text-foreground">x</button>}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Quick reply buttons</span>
                  <button type="button" onClick={() => addItem("quickReplies", 6)} className="text-sm text-primary hover:underline">+ Add</button>
                </div>
                {a.quickReplies.map((q, i) => (
                  <div key={i} className="flex gap-2">
                    <input className={input} value={q} onChange={(e) => setList("quickReplies", i, e.target.value)} />
                    <button type="button" onClick={() => removeItem("quickReplies", i)} className="text-muted-foreground hover:text-foreground">x</button>
                  </div>
                ))}
                {a.quickReplies.length === 0 && <p className="text-xs text-muted-foreground">No quick replies yet. Add a few common questions.</p>}
              </div>

              <label className="block space-y-1">
                <span className="text-sm font-medium">Teaser message</span>
                <input className={input} value={a.teaserMessage} onChange={(e) => set("teaserMessage", e.target.value)} />
              </label>
            </div>
          )}

                    {tab === "brand" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="text-sm font-medium">Theme color style</span>
                <div className="flex flex-wrap gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="radio" checked={a.colorMode === "solid"} onChange={() => set("colorMode", "solid")} />
                    Solid color
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" checked={a.colorMode === "gradient"} onChange={() => set("colorMode", "gradient")} />
                    Gradient
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-sm font-medium">Primary color</span>
                <div className="flex items-center gap-3">
                  <input type="color" value={a.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} className="h-10 w-14 cursor-pointer rounded border" />
                  <input className={input} value={a.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} placeholder="#2563eb" />
                </div>
                {ferr("primaryColor")}
              </div>

              {a.colorMode === "gradient" && (
                <div className="space-y-1">
                  <span className="text-sm font-medium">Secondary color (gradient)</span>
                  <div className="flex items-center gap-3">
                    <input type="color" value={a.secondaryColor} onChange={(e) => set("secondaryColor", e.target.value)} className="h-10 w-14 cursor-pointer rounded border" />
                    <input className={input} value={a.secondaryColor} onChange={(e) => set("secondaryColor", e.target.value)} placeholder="#00ac54" />
                  </div>
                  {ferr("secondaryColor")}
                </div>
              )}

              <div className="space-y-2">
                <span className="text-sm font-medium">Send button color</span>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={a.useBrandColorForSendButton} onChange={(e) => { const checked = e.target.checked; set("useBrandColorForSendButton", checked); if (checked) set("sendButtonColor", a.primaryColor); }} />
                  Use brand color
                </label>
                {!a.useBrandColorForSendButton && (
                  <div className="flex items-center gap-3">
                    <input type="color" value={a.sendButtonColor} onChange={(e) => set("sendButtonColor", e.target.value)} className="h-10 w-14 cursor-pointer rounded border" />
                    <input className={input} value={a.sendButtonColor} onChange={(e) => set("sendButtonColor", e.target.value)} placeholder="#2563eb" />
                  </div>
                )}
                {ferr("sendButtonColor")}
              </div>

                            <div className="space-y-2">
                <span className="text-sm font-medium">Brand icon (PNG)</span>
                <div className="flex items-center gap-3">
                  {a.brandIconUrl ? (
                    <img src={a.brandIconUrl} alt="Brand icon" className="h-12 w-12 rounded-lg border border-border bg-white object-contain p-1" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">PNG</div>
                  )}
                  <div className="space-y-2">
                    <input type="file" accept="image/png" className="block text-sm" onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.type !== "image/png") { setError("Brand icon must be a PNG file."); e.target.value=""; return; }
                        const img = new Image();
                        const objUrl = URL.createObjectURL(file);
                        img.onload = () => {
                          const max = 128;
                          const scale = Math.min(1, max / Math.max(img.width, img.height));
                          const w = Math.max(1, Math.round(img.width * scale));
                          const h = Math.max(1, Math.round(img.height * scale));
                          const canvas = document.createElement("canvas");
                          canvas.width = w; canvas.height = h;
                          const ctx = canvas.getContext("2d");
                          if (!ctx) { setError("Could not process image."); URL.revokeObjectURL(objUrl); return; }
                          ctx.clearRect(0,0,w,h);
                          ctx.drawImage(img, 0, 0, w, h);
                          const dataUrl = canvas.toDataURL("image/png");
                          URL.revokeObjectURL(objUrl);
                          if (dataUrl.length > 300000) { setError("Brand icon is too large after compression. Use a smaller PNG."); return; }
                          set("brandIconUrl", dataUrl);
                          setError(null);
                        };
                        img.onerror = () => { URL.revokeObjectURL(objUrl); setError("Could not read PNG file."); };
                        img.src = objUrl;
                      }} />
                    {a.brandIconUrl && (<button type="button" onClick={() => set('brandIconUrl', '')} className="text-xs text-red-600 hover:underline">Remove icon</button>)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Optional. PNG only. Image is resized/compressed automatically.</p>
                {ferr("brandIconUrl")}
              </div>

<div className="space-y-2">
                <span className="text-sm font-medium">Bot launcher icon</span>
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="radio" checked={a.launcherIcon === "chat"} onChange={() => set("launcherIcon", "chat")} />
                    Chat icon
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" checked={a.launcherIcon === "bot"} onChange={() => set("launcherIcon", "bot")} />
                    Bot icon
                  </label>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-border p-4">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={a.showCallIcon} onChange={(e) => set("showCallIcon", e.target.checked)} />
                  Show call icon in chatbot header
                </label>
                {a.showCallIcon && (
                  <label className="block space-y-1">
                    <span className="text-sm font-medium">Phone number</span>
                    <input className={input} value={a.supportPhone} onChange={(e) => set("supportPhone", e.target.value)} placeholder="+94 77 123 4567" />
                    {ferr("supportPhone")}
                    <p className="text-xs text-muted-foreground">This number is used when users tap the call icon.</p>
                  </label>
                )}
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                The selected color is used for the chatbot header, user message bubbles, and buttons.
              </div>
            </div>
          )}
{tab === "domains" && (
            <div className="space-y-4">
              <div>
                <span className="text-sm font-medium">Allowed domains</span>
                <p className="mt-1 text-xs text-muted-foreground">
                  Restrict where this chatbot can be embedded. Add domains like <code>example.com</code> or <code>app.example.com</code>.
                  Leave empty to allow all domains.
                </p>
              </div>

              <div className="space-y-2">
                {a.allowedDomains.map((d, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex gap-2">
                      <input
                        className={input}
                        value={d}
                        onChange={(e) => {
                          setList("allowedDomains", i, e.target.value);
                          setFieldErrors((prev) => {
                            const k = `allowedDomains.${i}`;
                            if (!prev[k]) return prev;
                            const next = { ...prev };
                            delete next[k];
                            return next;
                          });
                        }}
                        placeholder="example.com"
                      />
                      <button type="button" onClick={() => removeItem("allowedDomains", i)} className="text-muted-foreground hover:text-foreground">x</button>
                    </div>
                    {ferr(`allowedDomains.${i}`)}
                  </div>
                ))}
                {ferr("allowedDomains")}
                <button type="button" onClick={() => addItem("allowedDomains", 20)} className="text-sm text-primary hover:underline">+ Add domain</button>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                Domain restriction is checked when the widget loads. If a domain is not allowed, the chatbot will not respond.
              </div>
            </div>
          )}

          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">{error}</p>}

          <button onClick={save} disabled={pending} className="rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50">
            {pending ? "Saving..." : "Save changes"}
          </button>
        </div>

        {/* Live preview */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="relative h-[calc(100vh-12rem)] min-h-[560px] overflow-hidden rounded-xl border border-border bg-muted/40 p-4">
            <p className="mb-2 text-sm font-medium text-muted-foreground">Live preview</p>
            <div className={`absolute inset-x-4 top-12 bottom-20 flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl ${a.position === "left" ? "sm:left-4 sm:right-auto sm:w-[360px]" : "sm:right-4 sm:left-auto sm:w-[360px]"}`}>
              <div className="flex items-center justify-between px-4 py-3 text-white" style={{ background: headerBg }}>
                <div className="flex items-center gap-3 min-w-0">
                  {a.brandIconUrl ? <img src={a.brandIconUrl} alt="" className="h-9 w-9 rounded-full bg-white/20 object-contain p-0.5" /> : null}
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{a.botName || "Bot name"}</div>
                    <div className="text-xs opacity-90 truncate">{a.headerSubtitle || "Usually replies instantly"}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {a.showCallIcon && (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15" title={a.supportPhone || "Call"}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12.81 19.79 19.79 0 0 1 1.08 4.16 2 2 0 0 1 3.06 2h3a2 2 0 0 1 2 1.72c.13 1 .37 1.98.72 2.92a2 2 0 0 1-.45 2.11L7.09 10a16 16 0 0 0 6.91 6.91l1.27-1.27a2 2 0 0 1 2.11-.45c.94.35 1.92.59 2.92.72A2 2 0 0 1 22 17.92z" fill="currentColor" />
                      </svg>
                    </div>
                  )}
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-lg leading-none">×</div>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm">
                {a.welcomeMessages.filter((m) => m.trim()).map((m, i) => (
                  <div key={i} className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-foreground">{m}</div>
                ))}
                <div className="self-end rounded-2xl rounded-tr-sm px-3 py-2 text-white" style={{ backgroundColor: a.primaryColor }}>Can I ask something?</div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-foreground">Sure — I can help with that.</div>
              </div>

              {a.quickReplies.filter((q) => q.trim()).length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
                  {a.quickReplies.filter((q) => q.trim()).slice(0, 4).map((q, i) => (
                    <span key={i} className="rounded-full border px-3 py-1 text-xs text-foreground" style={{ borderColor: a.primaryColor }}>{q}</span>
                  ))}
                </div>
              )}

              <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">Message input...</div>
            </div>

            {a.teaserMessage && (
              <div className={`absolute bottom-6 rounded-full bg-card px-4 py-2 text-sm text-foreground shadow ${a.position === "left" ? "left-20" : "right-20"}`}>
                {a.teaserMessage}
              </div>
            )}
            <button
              className={`absolute bottom-4 grid h-14 w-14 place-items-center rounded-full text-white shadow-lg ${a.position === "left" ? "left-4" : "right-4"}`}
              style={{ backgroundColor: a.primaryColor }}
              aria-label="Chat preview button"
            >
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}




