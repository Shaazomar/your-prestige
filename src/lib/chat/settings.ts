import { cache } from "react";
import { prisma } from "@/lib/prisma";

import { DEFAULT_CHAT_GREETING } from "./defaults";

export { DEFAULT_CHAT_GREETING };

export interface ChatSettings {
  enabled: boolean;
  greeting: string;
}

/** Admin-controlled switches for the site assistant (Settings → Chat assistant). */
export const getChatSettings = cache(async (): Promise<ChatSettings> => {
  try {
    const rows = await prisma.setting.findMany({ where: { key: { in: ["chat.enabled", "chat.greeting"] } } });
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const greeting = typeof map["chat.greeting"] === "string" ? map["chat.greeting"].trim() : "";
    return { enabled: map["chat.enabled"] !== false, greeting: greeting || DEFAULT_CHAT_GREETING };
  } catch {
    return { enabled: true, greeting: DEFAULT_CHAT_GREETING };
  }
});
