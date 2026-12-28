"use client";

import { Mail, MessageCircle } from "lucide-react";
import { useState } from "react";
import { lessonsOf, type Topic } from "@/content/curriculum";
import { callMessage, callSubject, mentorContact } from "@/content/mentor";
import { saveCall, setName, useProfile, type CallRequest } from "@/lib/profile";
import { Dialog, DialogHeader } from "./dialog";

const field = "mt-2 w-full rounded-lg border border-line bg-bg px-3.5 text-[15px] outline-none focus:border-accent";
const button = "flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-[15px] font-medium";

/** The local "YYYY-MM-DDTHH:mm" form that datetime-local inputs use. */
const toInput = (at: number) => new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
/** Names the time zone, because the mentor may be in another one. */
const spelled = (at: number) =>
  new Date(at).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short" });

function MentorCallForm({ topic, openedAt, onClose }: { topic: Topic; openedAt: number; onClose: () => void }) {
  const { name, calls } = useProfile();
  const previous = calls[topic.slug];
  const [sameTime, setSameTime] = useState(false);

  const send = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget, e.nativeEvent.submitter);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const times: CallRequest["times"] = [Date.parse(text("first")), Date.parse(text("second"))];
    if (times[0] === times[1]) return setSameTime(true);

    const channel = text("channel") as CallRequest["channel"];
    const facts = { name: text("name"), skill: topic.title, lessons: lessonsOf(topic).length, times: times.map(spelled), note: text("note") };
    const body = encodeURIComponent(callMessage(facts));
    if (channel === "whatsapp") window.open(`https://wa.me/${mentorContact.phone?.replace(/\D/g, "") ?? ""}?text=${body}`, "_blank", "noreferrer");
    else window.open(`mailto:${mentorContact.email ?? ""}?subject=${encodeURIComponent(callSubject(facts))}&body=${body}`, "_self");

    setName(facts.name);
    saveCall(topic.slug, { times, note: facts.note, channel });
    onClose();
  };

  return (
    <form onSubmit={send} className="flex max-h-[88dvh] flex-col">
      <DialogHeader title="Book your Real Industry Talk" detail={topic.title} onClose={onClose} />

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
        <label className="block">
          <span className="text-sm font-medium">Your name</span>
          {/* The pattern asks for at least one character that is not a space. */}
          <input name="name" defaultValue={name} required pattern=".*\S.*" title="Enter your name" maxLength={60} autoComplete="name" className={`${field} h-10`} />
        </label>
        <fieldset>
          <legend className="text-sm font-medium">Two times that suit you</legend>
          <div className="grid gap-x-3 sm:grid-cols-2">
            {(["first", "second"] as const).map((key, i) => (
              <input
                key={key}
                type="datetime-local"
                name={key}
                aria-label={`${i ? "Second" : "First"} time`}
                aria-describedby={sameTime ? "same-time" : undefined}
                required
                min={toInput(openedAt)}
                defaultValue={previous && previous.times[i] > openedAt ? toInput(previous.times[i]) : undefined}
                onChange={() => setSameTime(false)}
                className={`${field} h-10 min-w-0`}
              />
            ))}
          </div>
          {sameTime && <p id="same-time" role="alert" className="mt-2 text-sm text-hard">Pick two different times, so the mentor has a choice.</p>}
        </fieldset>
        <label className="block">
          <span className="text-sm font-medium">What do you want to talk about? <span className="font-normal text-muted">(optional)</span></span>
          <textarea name="note" defaultValue={previous?.note} rows={3} maxLength={500} className={`${field} resize-y py-2.5 leading-relaxed`} />
        </label>
      </div>

      <footer className="border-t border-line px-5 py-4 sm:px-6">
        <p className="text-sm text-muted">
          Your request opens as a message, ready to send.
          {!(mentorContact.email && mentorContact.phone) && " If no contact is filled in, choose your placement team."}
        </p>
        <div className="mt-3.5 flex justify-end gap-2.5 max-sm:flex-col-reverse">
          <button type="submit" name="channel" value="email" className={`${button} border border-line bg-bg hover:bg-raised`}><Mail size={16} aria-hidden /> Open in email</button>
          <button type="submit" name="channel" value="whatsapp" className={`${button} bg-accent text-on-accent hover:opacity-90`}><MessageCircle size={16} aria-hidden /> Open in WhatsApp</button>
        </div>
      </footer>
    </form>
  );
}

export function MentorCallDialog({ target, onClose }: { target: { topic: Topic; openedAt: number } | null; onClose: () => void }) {
  return (
    <Dialog label="Book your Real Industry Talk" onClose={onClose}>
      {target && <MentorCallForm topic={target.topic} openedAt={target.openedAt} onClose={onClose} />}
    </Dialog>
  );
}
