"use client";

import { createStore } from "./store";

export type Channel = "whatsapp" | "email" | "call";
/** callId: the voice agent's call, for a reminder sent by phone. */
export type Reminder = { student: string; template: string; channel: Channel; at: number; callId?: string };

const store = createStore<{ log: Reminder[]; phones: Record<string, string> }>("curated:reminders", { log: [], phones: {} });

/** Newest first. */
export const useReminders = () => store.useValue().log;
/** Numbers typed in the reminder window, by learner. */
export const usePhones = () => store.useValue().phones;
export const savePhone = (student: string, phone: string) => store.set({ phones: { ...store.read().phones, [student]: phone } });
/** Returns the time it was logged, which also identifies it. */
export function logReminder(reminder: Omit<Reminder, "at">) {
  const at = Date.now();
  store.set({ log: [{ ...reminder, at }, ...store.read().log] });
  return at;
}
export const removeReminder = (at: number) => store.set({ log: store.read().log.filter((r) => r.at !== at) });

export const channelNames: Record<Channel, string> = { whatsapp: "WhatsApp", email: "Email", call: "AI call" };
export const reminderDate = (at: number) => new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
