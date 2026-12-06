"use client";

import { setWaGreeting } from "@/lib/whatsapp-message";

/** Hands the admin-set WhatsApp greeting to the client-side message builders. */
export function WhatsAppGreetingSync({ greeting }: { greeting: string }) {
  setWaGreeting(greeting);
  return null;
}
