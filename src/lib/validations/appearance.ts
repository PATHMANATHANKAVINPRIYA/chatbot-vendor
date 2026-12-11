import { z } from "zod";

export function normalizeDomainInput(value: string): string {
  let v = value.trim().toLowerCase();
  if (!v) return "";
  // Allow full URL paste; extract host.
  if (v.includes("://")) {
    try {
      v = new URL(v).host.toLowerCase();
    } catch {
      // fall through to manual cleanup
    }
  } else {
    // Remove path/query fragments if user pasted without protocol.
    v = v.split("/")[0]?.split("?")[0]?.split("#")[0] ?? v;
  }
  v = v.replace(/^\.+|\.+$/g, "");
  return v;
}

const domainRegex =
  /^(localhost|(\d{1,3}\.){3}\d{1,3}|([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})(:\d{1,5})?$/;

export const domainSchema = z
  .string()
  .transform((v) => normalizeDomainInput(v))
  .refine((v) => v.length > 0, "Domain is required.")
  .refine((v) => v.length <= 253, "Domain is too long.")
  .refine((v) => domainRegex.test(v), "Enter a valid domain (e.g. example.com).");

const phoneSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\+?[0-9\s\-()]{7,20}$/.test(v), "Enter a valid phone number.");

export const appearanceSchema = z.object({
  botName: z.string().trim().min(1, "Bot name is required.").max(60, "Bot name is too long."),
  headerSubtitle: z.string().trim().max(80, "Header subtitle is too long."),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Primary color must be a valid hex color."),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Secondary color must be a valid hex color."),
  colorMode: z.enum(["solid", "gradient"]),
  position: z.enum(["left", "right"]),
  welcomeMessages: z
    .array(z.string())
    .transform((items) => items.map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().min(1).max(300)).min(1, "Add at least one welcome message.").max(5)),
  quickReplies: z
    .array(z.string())
    .transform((items) => items.map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().min(1).max(80)).max(6)),
  teaserMessage: z.string().trim().max(120, "Teaser message is too long."),
  allowedDomains: z
    .array(z.string())
    .max(20, "You can add up to 20 domains.")
    .superRefine((domains, ctx) => {
      const seen = new Set<string>();
      domains.forEach((raw, i) => {
        const d = normalizeDomainInput(raw);
        if (!d) return; // ignore empty rows
        const parsed = domainSchema.safeParse(d);
        if (!parsed.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [i],
            message: parsed.error.issues[0]?.message || "Invalid domain.",
          });
          return;
        }
        const normalized = parsed.data;
        if (seen.has(normalized)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [i],
            message: `Duplicate domain: ${normalized}`,
          });
          return;
        }
        seen.add(normalized);
      });
    })
    .transform((domains) => {
      const out: string[] = [];
      const seen = new Set<string>();
      for (const raw of domains) {
        const n = normalizeDomainInput(raw);
        if (!n || seen.has(n)) continue;
        seen.add(n);
        out.push(n);
      }
      return out;
    }),
  launcherIcon: z.enum(["chat", "bot"]),
  sendButtonColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Send button color must be a valid hex color."),
  useBrandColorForSendButton: z.boolean(),
  showCallIcon: z.boolean(),
  supportPhone: phoneSchema,
  brandIconUrl: z
    .string()
    .trim()
    .max(300000, "Brand icon is too large.")
    .refine(
      (v) => v === "" || v.startsWith("data:image/png;base64,") || /^https?:\/\/.+/i.test(v),
      "Brand icon must be a PNG image."
    ),
}).superRefine((val, ctx) => {
  if (val.showCallIcon && !val.supportPhone.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["supportPhone"],
      message: "Phone number is required when call icon is enabled.",
    });
  }
});

export type AppearanceInput = z.infer<typeof appearanceSchema>;
