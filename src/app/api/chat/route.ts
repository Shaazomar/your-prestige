import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { respond } from "@/lib/chat/engine";
import { getKnowledge, makeTools } from "@/lib/chat/knowledge";
import { EMPTY_STATE, type ChatState } from "@/lib/chat/types";

export const dynamic = "force-dynamic";

/**
 * The site assistant. Stateless: the client sends the conversation state it
 * was last given, the engine answers and returns the next state. Each turn is
 * appended to the visitor's `Conversation` row for the admin transcript.
 */

const filters = z.object({ q: z.string().max(80).optional(), brand: z.string().max(60).optional(), category: z.string().max(60).optional(), color: z.string().max(60).optional(), finish: z.string().max(60).optional(), size: z.string().max(60).optional() });
const stateSchema = z.object({
  filters: filters.default({}),
  wanted: z.object({ color: z.string().max(30).optional(), finish: z.string().max(30).optional(), size: z.string().max(30).optional() }).default({}),
  flow: z.enum(["callback", "quote", "visit"]).nullable().default(null),
  awaiting: z.enum(["name", "phone", "showroom", "category", "confirm"]).nullable().default(null),
  lead: z.object({ name: z.string().max(60).optional(), phone: z.string().max(20).optional(), showroomSlug: z.string().max(80).optional() }).default({}),
  lastIntent: z.string().max(40).nullable().default(null),
  misses: z.number().int().min(0).max(50).default(0),
  turns: z.number().int().min(0).max(1000).default(0),
  leadSaved: z.boolean().default(false),
});

const body = z.object({
  sessionId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/),
  message: z.string().max(500),
  state: z.unknown().optional(),
});

// Per-IP limit: generous for a person typing, tight for a script.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > 60_000) hits.delete(k);
  return recent.length > 30;
}

const MAX_STORED = 200;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "Too many messages — please wait a moment." }, { status: 429 });

  const enabled = await prisma.setting.findUnique({ where: { key: "chat.enabled" } }).catch(() => null);
  if (enabled?.value === false) return NextResponse.json({ error: "The assistant is offline." }, { status: 503 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { sessionId, message } = parsed.data;
  const prev = stateSchema.safeParse(parsed.data.state ?? {});
  const state: ChatState = prev.success ? (prev.data as ChatState) : EMPTY_STATE;

  let leadId: string | null = null;
  const kb = await getKnowledge();
  const result = await respond(message, state, kb, makeTools((id) => (leadId = id)));

  // The transcript is a record, not a dependency: a failed write never costs the visitor their answer.
  try {
    const now = new Date().toISOString();
    const assistantText = [
      ...result.messages,
      ...(result.products ?? []).map((p) => `• ${p.name} (${p.brand}) ${p.href}`),
    ].join("\n");
    const turn = [
      ...(message.trim() ? [{ role: "user", content: message.trim(), at: now }] : []),
      { role: "assistant", content: assistantText, at: now, intent: result.intent, understood: result.understood },
    ];
    const existing = await prisma.conversation.findFirst({ where: { sessionId, deletedAt: null }, select: { id: true, messages: true } });
    if (existing) {
      const all = [...((existing.messages as unknown[]) ?? []), ...turn].slice(-MAX_STORED);
      await prisma.conversation.update({
        where: { id: existing.id },
        data: { messages: all as object[], ...(leadId ? { leadId, leadExtracted: true } : {}) },
      });
    } else if (message.trim()) {
      await prisma.conversation.create({ data: { sessionId, messages: turn as object[], ...(leadId ? { leadId, leadExtracted: true } : {}) } });
    }
  } catch (err) {
    console.error("chat transcript write failed", err);
  }

  return NextResponse.json(result);
}
