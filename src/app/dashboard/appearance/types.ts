export type Appearance = {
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
};

export const DEFAULT_APPEARANCE: Appearance = {
  botName: "Support Assistant",
  headerSubtitle: "Usually replies instantly",
  primaryColor: "#2563eb",
  secondaryColor: "#00ac54",
  colorMode: "gradient",
  position: "right",
  welcomeMessages: ["Hi there! How can I help you today?"],
  quickReplies: [],
  teaserMessage: "Need help? Ask me anything",
  allowedDomains: [],
  launcherIcon: "chat",
  sendButtonColor: "#2563eb",
  useBrandColorForSendButton: true,
  showCallIcon: false,
  supportPhone: "",
  brandIconUrl: "",
};

// database row (snake_case) -> form values (camelCase)
export function fromRow(row: Record<string, unknown> | null): Appearance {
  if (!row) return DEFAULT_APPEARANCE;
  const colorMode = row.color_mode === "solid" ? "solid" : "gradient";
  return {
    botName: String(row.bot_name ?? DEFAULT_APPEARANCE.botName),
    headerSubtitle: String(row.header_subtitle ?? DEFAULT_APPEARANCE.headerSubtitle),
    primaryColor: String(row.primary_color ?? DEFAULT_APPEARANCE.primaryColor),
    secondaryColor: String(row.secondary_color ?? DEFAULT_APPEARANCE.secondaryColor),
    colorMode,
    position: row.position === "left" ? "left" : "right",
    welcomeMessages: (row.welcome_messages as string[]) ?? DEFAULT_APPEARANCE.welcomeMessages,
    quickReplies: (row.quick_replies as string[]) ?? [],
    teaserMessage: String(row.teaser_message ?? ""),
    allowedDomains: Array.isArray(row.allowed_domains) ? (row.allowed_domains as string[]).filter(Boolean) : [],
    launcherIcon: row.launcher_icon === "bot" ? "bot" : "chat",
    sendButtonColor: String(row.send_button_color ?? row.primary_color ?? DEFAULT_APPEARANCE.sendButtonColor),
    useBrandColorForSendButton: row.use_brand_color_for_send_button !== false,
    showCallIcon: row.show_call_icon === true,
    supportPhone: String(row.support_phone ?? ""),
    brandIconUrl: String(row.brand_icon_url ?? ""),
  };
}
