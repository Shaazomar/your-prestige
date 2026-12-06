"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, RotateCcw, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatReply, ChatState, ProductCard } from "@/lib/chat/types";

/**
 * The assistant's conversation window. Loaded only when a visitor opens it.
 *
 * Replies arrive as a few short messages; each is shown after a brief typing
 * pause scaled to its length, the way a person types, rather than as one
 * block. The conversation survives page navigation and reloads within the
 * tab (sessionStorage), and the server only ever sees the state it handed
 * back last time.
 */

interface Bubble {
  id: string;
  role: "user" | "assistant";
  text?: string;
  products?: ProductCard[];
  more?: { label: string; href: string };
  links?: { label: string; href: string; external?: boolean }[];
}

interface Saved {
  bubbles: Bubble[];
  state: ChatState | null;
  chips: string[];
}

const STORE_KEY = "prestige-chat";
const SESSION_KEY = "prestige-chat-session";
const START_CHIPS = ["Bathware", "Tiles", "Find a showroom", "Book a visit", "Get a quote"];

let counter = 0;
const uid = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

function sessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `s_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `s_${Math.random().toString(36).slice(2, 14)}`;
  }
}

function load(greeting: string): Saved {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    /* fall through to a fresh chat */
  }
  return { bubbles: [{ id: uid(), role: "assistant", text: greeting }], state: null, chips: START_CHIPS };
}

/** A human-feeling pause before a message appears: longer text, longer typing. */
function typingDelay(text: string, reduced: boolean) {
  if (reduced) return 150;
  return Math.min(1400, 350 + text.length * 12);
}

export default function ChatPanel({ greeting, whatsappHref, onClose }: { greeting: string; whatsappHref: string; onClose: () => void }) {
  const [saved, setSaved] = useState<Saved>(() => load(greeting));
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...saved, bubbles: saved.bubbles.slice(-80) }));
    } catch {
      /* storage full or blocked: the chat still works for this page */
    }
  }, [saved]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: reduced.current ? "auto" : "smooth" });
  }, [saved.bubbles.length, typing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || busy) return;
      setInput("");
      setBusy(true);
      setSaved((s) => ({ ...s, chips: [], bubbles: [...s.bubbles, { id: uid(), role: "user", text: message }] }));
      setTyping(true);

      let data: ChatReply | null = null;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId: sessionId(), message, state: saved.state }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error ?? "Something went wrong");
        data = json as ChatReply;
      } catch (err) {
        setTyping(false);
        setBusy(false);
        setSaved((s) => ({
          ...s,
          chips: ["Try again"],
          bubbles: [
            ...s.bubbles,
            { id: uid(), role: "assistant", text: `${err instanceof Error ? err.message : "I couldn't connect"}. You can also reach the team on WhatsApp.`, links: [{ label: "Chat on WhatsApp", href: whatsappHref, external: true }] },
          ],
        }));
        return;
      }

      // Messages one at a time; cards and links ride on the last one.
      const parts = data.messages;
      for (let i = 0; i < parts.length; i++) {
        setTyping(true);
        await new Promise((r) => setTimeout(r, typingDelay(parts[i], reduced.current)));
        const last = i === parts.length - 1;
        setSaved((s) => ({
          ...s,
          bubbles: [
            ...s.bubbles,
            { id: uid(), role: "assistant", text: parts[i], ...(last ? { products: data.products, more: data.more, links: data.links } : {}) },
          ],
        }));
      }
      setTyping(false);
      setBusy(false);
      setSaved((s) => ({ ...s, state: data.state, chips: data.chips ?? [] }));
      inputRef.current?.focus();
    },
    [busy, saved.state, whatsappHref]
  );

  const lastUser = [...saved.bubbles].reverse().find((b) => b.role === "user")?.text;

  function restart() {
    setSaved({ bubbles: [{ id: uid(), role: "assistant", text: greeting }], state: null, chips: START_CHIPS });
    inputRef.current?.focus();
  }

  return (
    <div
      role="dialog"
      aria-label="Chat with the Prestige assistant"
      className={cn(
        "fixed z-50 flex flex-col overflow-hidden bg-surface text-text",
        // Full screen on phones; a panel anchored to the launcher on larger screens.
        "inset-0 sm:inset-auto sm:bottom-24 sm:right-5 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:border-line sm:shadow-lift md:right-7"
      )}
    >
      <header className="flex items-center gap-3 border-b border-line px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-text text-sm font-semibold text-surface" aria-hidden="true">
          P
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">Prestige Assistant</p>
          <p className="truncate text-xs text-muted">Automated assistant · usually instant</p>
        </div>
        <button type="button" onClick={restart} className="rounded-full p-2 text-muted transition-colors hover:bg-text/5 hover:text-text" aria-label="Start a new conversation" title="Start over">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button type="button" onClick={onClose} className="rounded-full p-2 text-muted transition-colors hover:bg-text/5 hover:text-text" aria-label="Close chat">
          <X className="h-5 w-5" />
        </button>
      </header>

      <div ref={logRef} role="log" aria-live="polite" aria-relevant="additions" className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
        {saved.bubbles.map((b) => (
          <Message key={b.id} bubble={b} onNavigate={() => window.innerWidth < 640 && onClose()} />
        ))}
        {typing && (
          <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-text/[0.06] px-4 py-3 w-fit" aria-label="Assistant is typing">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 140}ms` }} />
            ))}
          </div>
        )}
      </div>

      {saved.chips.length > 0 && !busy && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {saved.chips.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => send(c === "Try again" && lastUser ? lastUser : c)}
              className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:border-text hover:bg-text hover:text-surface"
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-line px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <label htmlFor="chat-input" className="sr-only">
          Type your message
        </label>
        <input
          id="chat-input"
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          autoComplete="off"
          placeholder="Ask about products, showrooms, visits…"
          // The site-wide focus outline is too heavy inside the panel; the ring below marks focus instead.
          style={{ outline: "none" }}
          className="min-w-0 flex-1 rounded-full bg-text/[0.05] px-4 py-2.5 text-[16px] outline-none placeholder:text-muted focus:outline-none focus-visible:outline-none focus:ring-1 focus:ring-line-strong sm:text-sm"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-text text-surface transition-opacity disabled:opacity-30"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

function Message({ bubble, onNavigate }: { bubble: Bubble; onNavigate: () => void }) {
  const mine = bubble.role === "user";
  return (
    <div className={cn("flex flex-col gap-2", mine ? "items-end" : "items-start")}>
      {bubble.text && (
        <p
          className={cn(
            "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
            mine ? "rounded-br-md bg-text text-surface" : "rounded-bl-md bg-text/[0.06]"
          )}
        >
          {bubble.text}
        </p>
      )}

      {bubble.products && bubble.products.length > 0 && (
        <div className="-mx-4 flex w-[calc(100%+2rem)] snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {bubble.products.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              onClick={onNavigate}
              className="group w-36 shrink-0 snap-start overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-text"
            >
              <div className="relative aspect-square bg-white">
                {p.image && <Image src={p.image} alt="" fill sizes="144px" className="object-contain p-2" />}
              </div>
              <div className="p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">{p.brand}</p>
                <p className="mt-0.5 line-clamp-2 text-xs font-medium leading-snug">{p.name}</p>
                {p.detail && <p className="mt-1 truncate text-[11px] text-muted">{p.detail}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}

      {(bubble.more || bubble.links?.length) && (
        <div className="flex flex-wrap gap-2">
          {bubble.more && (
            <Link href={bubble.more.href} onClick={onNavigate} className="inline-flex items-center gap-1 rounded-full bg-text px-3 py-1.5 text-xs font-medium text-surface">
              {bubble.more.label}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {bubble.links?.map((l) =>
            l.external || !l.href.startsWith("/") ? (
              <a
                key={l.href}
                href={l.href}
                target={l.href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:border-text"
              >
                {l.label}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link key={l.href} href={l.href} onClick={onNavigate} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:border-text">
                {l.label}
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );
}
