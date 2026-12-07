import { NextRequest, NextResponse, after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { notifyNewLead, sendBookingEmail } from "@/lib/notify";
import { upsertCalendarEvent } from "@/lib/google-calendar";
import { isSpamLead } from "@/lib/lead-spam";
import { videoLeadFields } from "@/lib/video-enquiry";
import { SHOWCASE_CATEGORY, productsForRefs } from "@/lib/showcase-videos";
import { resolveImageRef } from "@/lib/s3-url";

const leadSchema = z.object({
  type: z.enum(["CONTACT", "QUOTE", "VISIT", "CONCIERGE"]).default("CONTACT"),
  name: z.string().min(2, "Name is required").max(100),
  phone: z
    .string()
    .min(10, "Enter a valid phone number")
    .max(15)
    .regex(/^[+\d\s-]+$/, "Enter a valid phone number"),
  email: z.string().email().optional().or(z.literal("")),
  city: z.string().max(100).optional(),
  message: z.string().max(2000).optional(),
  interest: z.string().max(100).optional(),
  budget: z.string().max(50).optional(),
  visitDate: z.string().datetime().optional(),
  preferredTime: z.string().max(30).optional(),
  showroomSlug: z.string().max(150).optional(),
  /** Set when the enquiry was started from a home page video. */
  videoId: z.string().max(50).optional(),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
  /** Honeypot — see lib/lead-spam.ts. */
  website: z.string().max(200).optional(),
});

// Naive in-memory rate limit — replace with Upstash/redis in production
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now > entry.reset) {
    hits.set(ip, { count: 1, reset: now + 60_000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 5;
}

/**
 * Which clip an enquiry is about. A clip that has since been removed, or a
 * lookup that fails, still leaves a normal enquiry: never lose the lead.
 */
async function videoContext(videoId: string, message: string | undefined) {
  try {
    const video = await prisma.video.findFirst({
      where: { id: videoId, category: SHOWCASE_CATEGORY, published: true, deletedAt: null },
      select: { title: true, url: true, description: true },
    });
    if (!video) return null;
    const [products] = await productsForRefs([video.description]);
    return videoLeadFields(
      { title: video.title, url: resolveImageRef(video.url) || video.url },
      products.map((p) => p.name),
      message
    );
  } catch (err) {
    console.error("video lookup for lead failed:", err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Spam gets the same answer as a real enquiry, so the bot learns nothing,
  // but nothing is stored and no booking or email is created.
  if (isSpamLead(parsed.data)) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const data = { ...parsed.data };
  delete data.website;
  const { visitDate, email, preferredTime, showroomSlug, videoId, type, ...rest } = data;
  const video = videoId ? await videoContext(videoId, rest.message) : null;

  const lead = await prisma.lead.create({
    data: {
      ...rest,
      type,
      email: email || null,
      visitDate: visitDate ? new Date(visitDate) : null,
      source: "website",
      ...video,
    },
  });

  const showroom = showroomSlug
    ? await prisma.showroom.findFirst({
        where: { slug: showroomSlug, deletedAt: null },
        select: { id: true, name: true, locality: true, city: true, email: true },
      })
    : null;

  // Tell the team, after the visitor has their answer.
  after(() =>
    notifyNewLead({
      id: lead.id,
      type: lead.type,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      city: lead.city,
      message: lead.message,
      interest: lead.interest,
      budget: lead.budget,
      visitDate: lead.visitDate,
      preferredTime,
      source: lead.source,
      showroomName: showroom?.name,
      showroomEmail: showroom?.email,
    })
  );

  // A visit enquiry with a date becomes a real Booking so it lands in the
  // admin Bookings calendar, not just the leads pipeline.
  if (type === "VISIT" && visitDate) {
    const booking = await prisma.booking.create({
      data: {
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        requestedDate: new Date(visitDate),
        preferredTime: preferredTime || null,
        notes: lead.message,
        interestedIn: lead.interest ? [lead.interest] : undefined,
        leadId: lead.id,
        showroomId: showroom?.id ?? null,
        status: "PENDING",
      },
    });

    // Both integrations are env-gated no-ops until credentials are configured.
    const eventId = await upsertCalendarEvent(booking).catch(() => null);
    if (eventId) {
      await prisma.booking.update({ where: { id: booking.id }, data: { googleEventId: eventId } });
    }

    if (lead.email) {
      after(() =>
        sendBookingEmail("received", {
          name: lead.name,
          email: lead.email,
          requestedDate: new Date(visitDate),
          preferredTime,
          where: showroom ? `${showroom.name}, ${showroom.locality ?? showroom.city}` : "our showroom",
        })
      );
    }

    return NextResponse.json(
      { ok: true, id: lead.id, bookingId: booking.id },
      { status: 201 }
    );
  }

  return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
}
