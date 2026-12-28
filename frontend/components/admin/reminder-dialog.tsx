"use client";

import { Check, Copy, Mail, MessageCircle, Phone, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LiveCall, startCall } from "@/components/admin/call-view";
import { defaultPhone, factsFor, templatesFor } from "@/content/reminders";
import type { Student } from "@/content/students";
import { channelNames, logReminder, reminderDate, removeReminder, savePhone, usePhones, useReminders, type Channel } from "@/lib/reminders";
import { phoneNumber } from "@/lib/calls/phone";

const RECENT = 2 * 24 * 60 * 60 * 1000;
const icons = { whatsapp: MessageCircle, email: Mail, call: Phone };
const channels = Object.keys(icons) as Channel[];

const field = "w-full rounded-lg border border-line bg-bg px-3.5 text-[15px] outline-none focus:border-accent";
const secondary = "flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line bg-bg px-4 text-[15px] font-medium max-sm:flex-1 max-sm:px-2 hover:bg-raised";
const primary = "flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-[15px] font-medium max-sm:flex-1 max-sm:px-2 text-on-accent hover:opacity-90";
const focusRing = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

function ReminderForm({ student, openedAt, onClose }: { student: Student; openedAt: number; onClose: () => void }) {
  const options = templatesFor(student);
  const facts = factsFor(student, window.location.origin);
  const [templateId, setTemplateId] = useState(options[0].id);
  const [channel, setChannel] = useState<Channel>("call");
  // Edits are kept per template and channel, so switching back does not lose them.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [loggedAt, setLoggedAt] = useState<number | null>(null);
  const savedPhone = usePhones()[student.id];
  const [phone, setPhone] = useState(student.phone ?? savedPhone ?? defaultPhone);
  const [starting, setStarting] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [callId, setCallId] = useState<string | null>(null);
  const previous = useReminders().find((r) => r.student === student.id && r.at < openedAt);

  const template = options.find((t) => t.id === templateId)!;
  const bodyKey = `${templateId}:${channel === "call" ? "call" : "message"}`;
  const subjectKey = `${templateId}:subject`;
  const body = drafts[bodyKey] ?? (channel === "call" ? template.callPrompt(facts) : template.message(facts));
  const subject = drafts[subjectKey] ?? template.subject(facts);
  const edited = bodyKey in drafts || (channel === "email" && subjectKey in drafts);

  const change = (update: () => void) => {
    update();
    setCopied(false);
    setLoggedAt(null);
    setCallError(null);
  };
  const reset = () => setDrafts(Object.fromEntries(Object.entries(drafts).filter(([key]) => key !== bodyKey && key !== subjectKey)));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
    } catch {
      // Clipboard access can be refused. The text stays selectable.
    }
  };
  const log = () => setLoggedAt(logReminder({ student: student.id, template: template.name, channel }));

  const call = async () => {
    setStarting(true);
    setCallError(null);
    savePhone(student.id, phone);
    try {
      const callId = await startCall(phone, body);
      logReminder({ student: student.id, template: template.name, channel, callId });
      setCallId(callId);
    } catch (e) {
      setCallError((e as Error).message);
    } finally {
      setStarting(false);
    }
  };

  const number = phoneNumber(phone);

  return (
    <div className="flex max-h-[88dvh] flex-col">
      <header className="flex items-start gap-4 border-b border-line px-5 py-4 sm:px-6">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold tracking-tight">Remind {student.name}</h2>
          {previous && (
            <p className={`mt-0.5 text-sm ${openedAt - previous.at < RECENT ? "text-warn" : "text-muted"}`}>
              Last reminder: {channelNames[previous.channel]}, {reminderDate(previous.at)}.
              {openedAt - previous.at < RECENT && " Best to wait two days."}
            </p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text"><X size={19} /></button>
      </header>

      {callId ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6"><LiveCall id={callId} /></div>
          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-5 py-4 sm:px-6">
            <p className="min-w-0 flex-1 basis-56 text-sm text-muted">You can close this. The call goes on, and answers are saved under Reminders.</p>
            <button type="button" onClick={onClose} className={secondary}>Close</button>
          </footer>
        </>
      ) : (
        <>
          <div className="grid min-h-0 flex-1 gap-x-7 gap-y-5 overflow-y-auto px-5 py-5 sm:px-6 md:grid-cols-[15rem_minmax(0,1fr)]">
            <fieldset className="min-w-0">
              <legend className="text-sm font-medium">Template</legend>
              <div className="mt-2 flex flex-wrap gap-2 md:flex-col">
                {options.map((t) => (
                  <label key={t.id} className={`cursor-pointer rounded-lg border px-3 py-2 md:px-3.5 md:py-2.5 ${focusRing} ${t.id === templateId ? "border-accent bg-accent-soft" : "border-line hover:bg-surface"}`}>
                    <input type="radio" name="template" value={t.id} checked={t.id === templateId} onChange={() => change(() => setTemplateId(t.id))} className="sr-only" />
                    <span className="block text-[15px] font-medium leading-snug">{t.name}</span>
                    <span className="mt-0.5 text-[13px] leading-snug text-muted max-md:sr-only md:block">{t.when}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="min-w-0">
              <fieldset>
                <legend className="text-sm font-medium">Send by</legend>
                <div className="mt-2 flex gap-2">
                  {channels.map((c) => {
                    const Icon = icons[c];
                    return (
                      <label key={c} className={`flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[15px] sm:px-3.5 ${focusRing} ${c === channel ? "border-accent bg-accent-soft" : "border-line text-muted hover:text-text"}`}>
                        <input type="radio" name="channel" value={c} checked={c === channel} onChange={() => change(() => setChannel(c))} className="sr-only" />
                        <Icon size={16} aria-hidden /> {channelNames[c]}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {channel === "whatsapp" && <p className="mt-2.5 text-[13px] text-muted">{number ?? "No number saved. Pick the contact in WhatsApp."}</p>}
              {channel === "email" && <p className="mt-2.5 text-[13px] text-muted">{student.email}</p>}
              {channel === "call" && (
                <>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-muted">An automated agent asks these and notes the answers. Call only people who expect it.</p>
                  <label className="mt-4 block">
                    <span className="text-sm font-medium">Phone, with country code</span>
                    <input type="tel" autoComplete="off" value={phone} onChange={(e) => change(() => setPhone(e.target.value))} className={`${field} mt-2 h-10`} />
                  </label>
                </>
              )}

              {channel === "email" && (
                <label className="mt-4 block">
                  <span className="text-sm font-medium">Subject</span>
                  <input value={subject} onChange={(e) => change(() => setDrafts({ ...drafts, [subjectKey]: e.target.value }))} className={`${field} mt-2 h-10`} />
                </label>
              )}
              <label className="mt-4 block">
                <span className="text-sm font-medium">{channel === "call" ? "What to ask" : "Message"}</span>
                <textarea value={body} onChange={(e) => change(() => setDrafts({ ...drafts, [bodyKey]: e.target.value }))} rows={9} className={`${field} mt-2 resize-y py-3 leading-relaxed`} />
              </label>
              {edited && (
                <button type="button" onClick={() => change(reset)} className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-accent hover:underline"><RotateCcw size={13} aria-hidden /> Reset</button>
              )}
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line px-5 py-4 sm:px-6">
            <p role="status" className="min-w-0 flex-1 basis-full text-sm text-muted sm:basis-56">
              {loggedAt !== null && (
                <>
                  Opened in {channel === "email" ? "your email app" : "WhatsApp"} and logged.{" "}
                  <button type="button" className="font-medium text-accent hover:underline" onClick={() => { removeReminder(loggedAt); setLoggedAt(null); }}>
                    Not sent? Undo
                  </button>
                </>
              )}
            </p>
            {callError && <p role="alert" className="basis-full text-[15px] leading-relaxed text-hard">{callError}</p>}
            <button type="button" onClick={copy} className={secondary}>{copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? "Copied" : "Copy text"}</button>
            {channel === "whatsapp" && (
              <a href={`https://wa.me/${number?.slice(1) ?? ""}?text=${encodeURIComponent(body)}`} target="_blank" rel="noreferrer" onClick={log} className={primary}>
                <MessageCircle size={16} aria-hidden /> Open in WhatsApp
              </a>
            )}
            {channel === "email" && (
              <a href={`mailto:${student.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`} onClick={log} className={primary}>
                <Mail size={16} aria-hidden /> Open in email
              </a>
            )}
            {channel === "call" && (
              <button type="button" onClick={call} disabled={starting || !number} className={`${primary} disabled:cursor-default disabled:opacity-50`}>
                <Phone size={16} aria-hidden /> {starting ? "Starting the call…" : "Call now"}
              </button>
            )}
          </footer>
        </>
      )}
    </div>
  );
}

export function ReminderDialog({ target, onClose }: { target: { student: Student; openedAt: number } | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (target) ref.current?.showModal();
    else ref.current?.close();
  }, [target]);

  return (
    <dialog
      ref={ref}
      aria-label={target ? `Remind ${target.student.name}` : "Reminder"}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(54rem,calc(100vw-1.5rem))] max-w-none rounded-xl border border-line bg-bg p-0 text-text shadow-2xl"
    >
      {target && <ReminderForm student={target.student} openedAt={target.openedAt} onClose={onClose} />}
    </dialog>
  );
}
