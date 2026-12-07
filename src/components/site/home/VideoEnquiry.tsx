"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { buildWhatsAppLink, getWaGreeting } from "@/lib/whatsapp-message";
import type { ShowcaseVideo } from "@/lib/showcase-videos";

const field = "mt-1 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-base text-text placeholder:text-faint focus:border-gold focus:outline-none";

/**
 * Ask about a clip: a short form that saves a lead, or the same question on
 * WhatsApp. A native modal dialog, so focus, Escape and the backdrop behave
 * without extra code; it is a bottom sheet on phones.
 */
export function VideoEnquiry({ video, whatsapp, onClose }: { video: ShowcaseVideo; whatsapp: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (data.name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[+\d\s-]+$/.test(data.phone) || data.phone.replace(/\D/g, "").length < 10) return setError("Please enter a valid phone number.");

    setError("");
    setStatus("sending");
    try {
      const params = new URLSearchParams(window.location.search);
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "QUOTE",
          videoId: video.id,
          name: data.name.trim(),
          phone: data.phone.trim(),
          message: data.message.trim(),
          website: data.website,
          utmSource: params.get("utm_source") ?? undefined,
          utmMedium: params.get("utm_medium") ?? undefined,
          utmCampaign: params.get("utm_campaign") ?? undefined,
        }),
      });
      if (!res.ok) {
        setStatus("idle");
        return setError(res.status === 429 ? "Too many requests. Please try again in a minute." : "We couldn't send that. Please check your details.");
      }
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError("No connection. Please try again, or ask us on WhatsApp.");
    }
  }

  const whatsappHref = buildWhatsAppLink(
    whatsapp,
    [
      getWaGreeting(),
      "",
      `I watched your video "${video.title}" and would like to know more.`,
      ...video.products.map((p) => `• ${p.name}${p.brand ? ` (${p.brand})` : ""}`),
    ].join("\n")
  );

  const trackWhatsApp = () => {
    fetch("/api/analytics/whatsapp", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "VIDEO_CLICK", productName: `Video: ${video.title}`, sourcePage: window.location.pathname }),
    }).catch(() => {});
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // A press on the backdrop lands on the dialog itself.
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="video-enquiry-title"
      data-lenis-prevent
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-surface p-0 text-text shadow-2xl backdrop:bg-black/70 sm:m-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-eyebrow mb-2 text-faint">Enquire about this video</p>
            <h3 id="video-enquiry-title" className="truncate text-xl font-semibold tracking-tight">{video.title}</h3>
          </div>
          <button type="button" aria-label="Close" onClick={() => ref.current?.close()} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-text/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        {status === "sent" ? (
          <div className="py-6 text-center" role="status">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <p className="mt-4 font-semibold">Thank you, we have your enquiry.</p>
            <p className="mt-1 text-sm text-muted">Our team will call you back.</p>
            <button type="button" onClick={() => ref.current?.close()} className="mt-6 h-11 rounded-full bg-text px-8 text-sm font-semibold text-surface">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            {/* Honeypot: hidden from people, filled by bots. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px" />
            <label className="block text-sm font-medium">
              Name
              <input name="name" autoComplete="name" maxLength={100} required className={field} />
            </label>
            <label className="block text-sm font-medium">
              Phone
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={15} required className={field} />
            </label>
            <label className="block text-sm font-medium">
              Question <span className="font-normal text-faint">(optional)</span>
              <textarea name="message" rows={3} maxLength={500} placeholder="Is this available? What sizes does it come in?" className={field} />
            </label>

            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

            <button type="submit" disabled={status === "sending"} className="h-12 w-full rounded-full bg-text text-sm font-semibold text-surface disabled:opacity-60">
              {status === "sending" ? "Sending…" : "Send enquiry"}
            </button>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" onClick={trackWhatsApp} className="flex h-12 w-full items-center justify-center rounded-full border border-line text-sm font-semibold hover:border-[#25D366]">
              Ask on WhatsApp instead
            </a>
          </form>
        )}
      </div>
    </dialog>
  );
}
