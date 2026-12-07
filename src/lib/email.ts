/**
 * Transactional email via Resend. Configure with:
 *   RESEND_API_KEY
 *   EMAIL_FROM — e.g. "Prestige Tiles & Sanitary Ware <hello@prestigetilessanitary.com>"
 * Inactive (logs to the console instead) until both are set.
 */

export function isEmailConfigured(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/** Visitor-supplied text goes into HTML emails; never let it add markup. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface SendResult {
  sent: boolean;
  /** Why it was not sent: "not-configured", or the provider's message. */
  error?: string;
}

export async function sendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  /** Replies go here (e.g. the customer, on a staff alert). */
  replyTo?: string;
}): Promise<SendResult> {
  const to = Array.isArray(params.to) ? params.to : [params.to];
  if (!isEmailConfigured()) {
    console.log(`[email:not-configured] Would send "${params.subject}" to ${to.join(", ")}`);
    return { sent: false, error: "not-configured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to,
        subject: params.subject,
        html: params.html,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
      // A slow provider must not hold a visitor's request open.
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("Resend send failed:", res.status, text);
      let message = text;
      try {
        message = (JSON.parse(text) as { message?: string }).message ?? text;
      } catch {
        // keep the raw text
      }
      return { sent: false, error: message || `Resend returned ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.error("Resend send failed:", err);
    return { sent: false, error: err instanceof Error ? err.message : "Could not reach Resend" };
  }
}
