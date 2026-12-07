"use server";

import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import type { Prisma } from "@prisma/client";
import { revalidatePath, revalidateTag } from "next/cache";
import { getBusiness } from "@/lib/business";
import { LEAD_ALERT_KEY, parseEmailList, sendTestAlert } from "@/lib/notify";

/**
 * Everything here is read by the public site (lib/business.ts, the chat
 * assistant, analytics). Fields that nothing on the site read — a single
 * "business hours" string, WhatsApp display name / default message / support
 * hours, four WhatsApp feature toggles and a theme accent colour — were
 * removed: saving them changed nothing a visitor could see.
 */
export interface BusinessSettings {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  /** Footer and contact pages, e.g. "Monday–Saturday: 9:00 AM – 7:00 PM". */
  hoursWeekdays: string;
  hoursSunday: string;
  instagram: string;
  facebook: string;
  threads: string;

  /** WhatsApp number every "WhatsApp" button on the site opens. */
  whatsappNumber: string;
  /** First line of every WhatsApp message the site pre-fills. */
  whatsappGreeting: string;

  /** GA4 web measurement ID (G-XXXXXXXXXX). Empty = analytics off (or the NEXT_PUBLIC_GA_ID env fallback). */
  ga4MeasurementId: string;

  /** The website's automated chat assistant (the "Chat with us" button). */
  chatEnabled: boolean;
  /** Its opening message. Empty = the built-in greeting. */
  chatGreeting: string;
  /** Who is emailed when an enquiry arrives. Comma-separated. Empty = the business email above. */
  leadAlertEmail: string;
}

const KEYS = {
  name: "business.name",
  tagline: "business.tagline",
  phone: "business.phone",
  email: "business.email",
  address: "business.address",
  mapUrl: "business.mapUrl",
  hoursWeekdays: "business.hoursWeekdays",
  hoursSunday: "business.hoursSunday",
  instagram: "social.instagram",
  facebook: "social.facebook",
  threads: "social.threads",
  whatsappGreeting: "whatsapp.greeting",
  ga4MeasurementId: "analytics.ga4Id",
  chatGreeting: "chat.greeting",
  leadAlertEmail: LEAD_ALERT_KEY,
} as const;

export async function getBusinessSettings(): Promise<BusinessSettings> {
  await requirePermission("settings", "view");
  // Start from what the site actually shows (stored values, else its
  // built-in defaults), so a blank field never hides a live value.
  const [live, rows] = await Promise.all([
    getBusiness(),
    prisma.setting.findMany({ where: { key: { in: ["whatsapp.number", "analytics.ga4Id", "chat.enabled", "chat.greeting", LEAD_ALERT_KEY] } } }),
  ]);
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    name: live.name,
    tagline: live.tagline,
    phone: live.phone,
    email: live.email,
    address: live.address,
    mapUrl: live.mapUrl,
    hoursWeekdays: live.hoursWeekdays,
    hoursSunday: live.hoursSunday,
    instagram: live.instagram,
    facebook: live.facebook,
    threads: live.threads,
    whatsappNumber: (map["whatsapp.number"] as string) || live.whatsapp,
    whatsappGreeting: live.whatsappGreeting,
    ga4MeasurementId: (map["analytics.ga4Id"] as string) ?? "",
    chatEnabled: (map["chat.enabled"] as boolean) ?? true,
    chatGreeting: (map["chat.greeting"] as string) ?? "",
    leadAlertEmail: (map[LEAD_ALERT_KEY] as string) ?? "",
  };
}

export async function saveBusinessSettings(data: BusinessSettings) {
  const session = await requirePermission("settings", "settings");

  // A malformed ID would load a broken gtag script on every public page.
  const ga4 = (data.ga4MeasurementId ?? "").trim().toUpperCase();
  if (ga4 && !/^G-[A-Z0-9]{6,}$/.test(ga4)) throw new Error("Measurement ID must look like G-XXXXXXXXXX.");
  const wa = (data.whatsappNumber ?? "").replace(/[^\d+]/g, "");
  if (wa && wa.replace(/\D/g, "").length < 10) throw new Error("WhatsApp number needs the country code, e.g. +918182996633.");

  const alertRaw = String(data.leadAlertEmail ?? "").trim();
  const alertList = parseEmailList(alertRaw);
  const entries = alertRaw.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
  if (entries.length !== alertList.length) throw new Error("One of the alert email addresses isn't valid. Separate several with commas.");

  const mappings: Record<string, Prisma.InputJsonValue> = {
    "chat.enabled": !!data.chatEnabled,
    // The site reads business.whatsapp; whatsapp.number is kept in step for older readers.
    "business.whatsapp": wa,
    "whatsapp.number": wa,
  };
  for (const [field, key] of Object.entries(KEYS) as [keyof typeof KEYS, string][]) {
    const v = String(data[field] ?? "").trim();
    mappings[key] = field === "ga4MeasurementId" ? ga4 : field === "chatGreeting" ? v.slice(0, 400) : field === "leadAlertEmail" ? alertList.join(", ") : v;
  }

  await prisma.$transaction(
    Object.entries(mappings).map(([k, v]) =>
      prisma.setting.upsert({ where: { key: k }, create: { key: k, value: v }, update: { value: v } })
    )
  );
  // Name, phone, hours, greeting and links are read by every public page.
  revalidatePath("/", "layout");
  // The chat assistant caches the phone, WhatsApp number and greeting.
  revalidateTag("chat-knowledge");
  await logAudit({ action: "settings.business.update", entity: "Setting", newValue: data, meta: { by: session.user.id } });
}

export interface IntegrationStatus {
  name: string;
  configured: boolean;
  envVars: string[];
}

export async function getIntegrationStatuses(): Promise<IntegrationStatus[]> {
  await requirePermission("settings", "view");
  return [
    { name: "Amazon S3 (Media Storage)", configured: !!((process.env.AWS_S3_BUCKET || process.env.S3_BUCKET) && process.env.AWS_ACCESS_KEY_ID), envVars: ["AWS_S3_BUCKET", "AWS_REGION", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"] },
    { name: "Resend (Email)", configured: !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM), envVars: ["RESEND_API_KEY", "EMAIL_FROM"] },
    { name: "Google Calendar", configured: !!(process.env.GOOGLE_SERVICE_ACCOUNT_JSON && process.env.GOOGLE_CALENDAR_ID), envVars: ["GOOGLE_SERVICE_ACCOUNT_JSON", "GOOGLE_CALENDAR_ID"] },
    { name: "Google Analytics 4", configured: !!(process.env.GA4_PROPERTY_ID && process.env.GOOGLE_ANALYTICS_SERVICE_ACCOUNT_JSON), envVars: ["GA4_PROPERTY_ID", "GOOGLE_ANALYTICS_SERVICE_ACCOUNT_JSON"] },
  ];
}

/** Sends a test message to the alert inboxes, so the owner can see email works. */
export async function sendTestEmail(): Promise<{ ok: boolean; message: string }> {
  await requirePermission("settings", "settings");
  const r = await sendTestAlert();
  if (r.sent) return { ok: true, message: `Test email sent to ${r.to.join(", ")}.` };
  if (r.error === "not-configured") return { ok: false, message: "Email isn't set up yet. Add RESEND_API_KEY and EMAIL_FROM in the server settings." };
  if (r.error === "no-recipient") return { ok: false, message: "Add an alert email address above (or a business email) and save first." };
  return { ok: false, message: `Resend refused it: ${r.error}` };
}
