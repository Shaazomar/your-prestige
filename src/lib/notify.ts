import { prisma } from "@/lib/prisma";
import { getBusiness } from "@/lib/business";
import { absoluteUrl } from "@/lib/seo-config";
import { escapeHtml as esc, sendEmail, type SendResult } from "@/lib/email";

/**
 * Every email the site sends, in one place: alerts to the team when an
 * enquiry arrives, and messages to customers about their visit. Nothing here
 * throws — an email problem must never fail a visitor's enquiry.
 */

export const LEAD_ALERT_KEY = "notifications.leadEmail";
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/** "a@x.com, b@y.com" → ["a@x.com", "b@y.com"], invalid and duplicate entries dropped. */
export function parseEmailList(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  const seen = new Set<string>();
  for (const part of raw.split(/[,;\n]/)) {
    const e = part.trim();
    if (EMAIL.test(e)) seen.add(e.toLowerCase());
  }
  return [...seen];
}

/**
 * Who hears about a new enquiry: the inboxes set in Settings → Email alerts,
 * plus the showroom it concerns. With neither, the business email on the site.
 */
export async function getAlertRecipients(showroomEmail?: string | null): Promise<string[]> {
  const row = await prisma.setting.findUnique({ where: { key: LEAD_ALERT_KEY } }).catch(() => null);
  const set = new Set(parseEmailList(row?.value));
  for (const e of parseEmailList(showroomEmail ?? "")) set.add(e);
  if (set.size === 0) {
    const b = await getBusiness().catch(() => null);
    for (const e of parseEmailList(b?.email ?? "")) set.add(e);
  }
  return [...set];
}

function shell(title: string, body: string): string {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a;line-height:1.55">
<h2 style="font-size:18px;margin:0 0 16px">${esc(title)}</h2>
${body}
<p style="margin-top:28px;color:#777;font-size:12px">Prestige Tiles &amp; Sanitary Ware</p>
</div>`;
}

const TYPE_LABEL: Record<string, string> = {
  CONTACT: "Contact enquiry",
  QUOTE: "Quote request",
  VISIT: "Showroom visit request",
  CONCIERGE: "Concierge request",
};

export interface LeadAlert {
  id: string;
  type: string;
  name: string;
  phone: string;
  email?: string | null;
  city?: string | null;
  message?: string | null;
  interest?: string | null;
  budget?: string | null;
  visitDate?: Date | null;
  preferredTime?: string | null;
  /** Where it came from, e.g. "website" or "chat-assistant". */
  source?: string | null;
  showroomName?: string | null;
  showroomEmail?: string | null;
}

/** Tell the team a new enquiry has arrived. */
export async function notifyNewLead(lead: LeadAlert): Promise<SendResult> {
  try {
    const to = await getAlertRecipients(lead.showroomEmail);
    if (to.length === 0) {
      console.warn("[notify] New lead but no alert email is set (Settings → Email alerts).");
      return { sent: false, error: "no-recipient" };
    }
    const label = TYPE_LABEL[lead.type] ?? "Enquiry";
    const rows: [string, string | null | undefined][] = [
      ["Name", lead.name],
      ["Phone", lead.phone],
      ["Email", lead.email],
      ["City", lead.city],
      ["Showroom", lead.showroomName],
      ["Interested in", lead.interest],
      ["Budget", lead.budget],
      [
        "Visit date",
        lead.visitDate
          ? `${lead.visitDate.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}${lead.preferredTime ? `, ${lead.preferredTime}` : ""}`
          : null,
      ],
      ["Message", lead.message],
      ["Came from", lead.source === "chat-assistant" ? "Website chat assistant" : lead.source === "home-video" ? "Home page video" : "Website form"],
    ];
    const table = rows
      .filter(([, v]) => v && String(v).trim())
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 14px 6px 0;color:#777;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${esc(v).replace(/\n/g, "<br>")}</td></tr>`
      )
      .join("");
    const html = shell(
      `${label} from ${lead.name}`,
      `<table style="border-collapse:collapse;font-size:14px">${table}</table>
<p style="margin-top:20px"><a href="${esc(absoluteUrl("/admin/leads"))}" style="background:#1a1a1a;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-size:14px">Open in admin</a></p>
<p style="color:#777;font-size:12px">Call or WhatsApp ${esc(lead.name)} on ${esc(lead.phone)}. Replying to this email reaches them directly${lead.email ? "" : " only if they gave an email, which they did not here"}.</p>`
    );
    return await sendEmail({
      to,
      subject: `New ${label.toLowerCase()} — ${lead.name}`,
      html,
      replyTo: lead.email || undefined,
    });
  } catch (err) {
    console.error("notifyNewLead failed:", err);
    return { sent: false, error: err instanceof Error ? err.message : "failed" };
  }
}

const dateOnly = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export interface BookingMail {
  name: string;
  email?: string | null;
  requestedDate: Date;
  preferredTime?: string | null;
  where: string;
}

export type BookingMailKind = "received" | "confirmed" | "rescheduled" | "cancelled" | "reminder";

/** A message to the customer about their showroom visit. Returns "no-email" when there is nobody to send to. */
export async function sendBookingEmail(kind: BookingMailKind, b: BookingMail): Promise<SendResult> {
  if (!b.email) return { sent: false, error: "no-email" };
  const when = `<strong>${esc(dateOnly(b.requestedDate))}</strong>${b.preferredTime ? ` around <strong>${esc(b.preferredTime)}</strong>` : ""}`;
  const at = `<strong>${esc(b.where)}</strong>`;
  const hi = `<p>Hi ${esc(b.name)},</p>`;
  const copy: Record<BookingMailKind, { subject: string; body: string }> = {
    received: {
      subject: "We received your showroom visit request",
      body: `${hi}<p>Thank you. We've received your request to visit ${at} on ${when}.</p><p>Our team will confirm your slot by phone or WhatsApp shortly.</p>`,
    },
    confirmed: {
      subject: "Your showroom visit is confirmed",
      body: `${hi}<p>Your visit to ${at} on ${when} is confirmed. We look forward to seeing you.</p>`,
    },
    rescheduled: {
      subject: "Your showroom visit has moved",
      body: `${hi}<p>Your visit to ${at} is now on ${when}. Reply to this email or call us if that doesn't suit you.</p>`,
    },
    cancelled: {
      subject: "Your showroom visit request",
      body: `${hi}<p>We're unable to keep your visit to ${at} on ${when}. We'd be glad to find another time — just reply to this email or give us a call.</p>`,
    },
    reminder: {
      subject: "Reminder: your showroom visit",
      body: `${hi}<p>A reminder of your visit to ${at} on ${when}. We look forward to seeing you.</p>`,
    },
  };
  const c = copy[kind];
  return sendEmail({ to: b.email, subject: c.subject, html: shell(c.subject, c.body) });
}

/** Sends a test message to the alert inboxes so the setup can be checked from admin. */
export async function sendTestAlert(): Promise<SendResult & { to: string[] }> {
  const to = await getAlertRecipients();
  if (to.length === 0) return { sent: false, error: "no-recipient", to };
  const r = await sendEmail({
    to,
    subject: "Test email from your Prestige website",
    html: shell(
      "Email is working",
      "<p>This is a test. New enquiries from the website, the contact and quote forms, visit requests and the chat assistant will arrive at this address.</p>"
    ),
  });
  return { ...r, to };
}
