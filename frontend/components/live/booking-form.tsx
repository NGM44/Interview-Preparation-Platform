"use client";

import { CalendarOff, ChevronLeft, ChevronRight, LoaderCircle, Plus, Send, X } from "lucide-react";
import { useRef, useState } from "react";
import { topics } from "@/content/curriculum";
import { bookLive, dayOf, freeTimes, from, hoursOf, startTimes, timeOf, useBusy, type Availability, type Range, type User } from "@/lib/live";
import { messageOf } from "@/lib/server";
import { field } from "../interview/new-interview";

const MIXED = "A mix of topics";
const MAX_GUESTS = 10;
const step = "grid size-9 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text disabled:cursor-default disabled:opacity-40";
const choice = "cursor-pointer rounded-lg border text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";
const picked = (on: boolean) => (on ? "border-accent bg-accent-soft" : "border-line hover:bg-surface");

function FreeTimes({ person, hours, checking }: { person?: Availability; hours: Range; checking: boolean }) {
  if (checking) return <span className="text-muted">Checking the calendar…</span>;
  if (!person) return null;
  if (!person.busy) return <span className="flex items-center gap-1.5 text-warn"><CalendarOff size={14} aria-hidden className="shrink-0" /> Free times can’t be shown</span>;
  const free = freeTimes(hours, person.busy);
  if (!free.length) return <span className="text-muted">Not free on this day</span>;
  return <span className="text-done">Free {free.map((range) => range.map(timeOf).join(" to ")).join(", ")}</span>;
}

/** Another person for the invite. Leaving the field adds them too, so that nobody is forgotten. */
function AddPerson({ known, onAdd }: { known: string[]; onAdd: (email: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const add = () => {
    const email = input.current!.value.trim().toLowerCase();
    if (!email || !input.current!.reportValidity()) return;
    onAdd(email);
    input.current!.value = "";
  };
  return (
    <div className="mt-3 flex gap-2">
      <input
        ref={input}
        type="email"
        list="known-people"
        aria-label="Email of another person to invite"
        placeholder="Invite another person by email"
        maxLength={254}
        autoComplete="off"
        onBlur={(e) => e.currentTarget.validity.valid && add()}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault(); // would send the invite
          add();
        }}
        className={field}
      />
      <datalist id="known-people">{known.map((email) => <option key={email} value={email} />)}</datalist>
      <button type="button" onClick={add} className="flex h-10 items-center gap-1.5 rounded-lg border border-line px-3.5 text-[15px] font-medium hover:bg-raised"><Plus size={16} aria-hidden /> Add</button>
    </div>
  );
}

function DayPicker({ today, day, onPick }: { today: Date; day: number; onPick: (day: number) => void }) {
  const [week, setWeek] = useState(0);
  const dateOf = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const days = Array.from({ length: 7 }, (_, i) => week * 7 + i);
  return (
    <fieldset>
      <div className="flex items-center justify-between">
        <legend className="float-left text-sm font-medium">Day</legend>
        <div className="flex">
          <button type="button" aria-label="Earlier days" disabled={week === 0} onClick={() => setWeek(week - 1)} className={step}><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Later days" onClick={() => setWeek(week + 1)} className={step}><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {days.map((n) => (
          <label key={n} className={`${choice} py-1.5 ${picked(n === day)}`}>
            <input type="radio" name="day" checked={n === day} onChange={() => onPick(n)} className="sr-only" />
            <span className="block text-xs text-muted">{dateOf(n).toLocaleDateString("en-IN", { weekday: "short" })}</span>
            <span className="block font-medium tabular-nums">{dateOf(n).getDate()}</span>
            <span className="block text-xs text-muted">{dateOf(n).toLocaleDateString("en-IN", { month: "short" })}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type Props = {
  user: User;
  interviewers: string[];
  minutes: number;
  known: string[];
  /** The title of the topic that is chosen at first. */
  topic: string;
  /** In Futurense points. */
  price: number;
  onBooked: (id: string, message: string) => void;
};

/** When each interviewer is free, who else comes, and the button that has Google send the invite. Candidates book for themselves. */
export function BookingForm({ user, interviewers, minutes, known, topic, price, onBooked }: Props) {
  const [now] = useState(() => Date.now());
  const [chosen, setChosen] = useState("");
  const isExpert = user.role === "expert";
  const [candidate, setCandidate] = useState(isExpert ? "" : user.email);
  const [guests, setGuests] = useState<string[]>([]);
  const [day, setDay] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");

  const interviewer = interviewers.includes(chosen) ? chosen : interviewers[0]; // the chosen one may have been removed
  const today = new Date(now);
  const hours = hoursOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() + day));
  const left = from(now / 1000, hours);
  const others = [...new Set([candidate, ...guests])].filter((email) => email && email !== interviewer);
  const { data, error, loading, reload } = useBusy(hours, interviewer, others);
  const people = (!loading && data) || [];
  const invited = people.filter((p) => p.email === interviewer || others.includes(p.email));
  const starts = invited.length ? startTimes(left, minutes, invited) : [];
  const hidden = invited.filter((p) => !p.busy);

  async function send(form: FormData) {
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const details = { interviewer, name: text("name"), email: text("email"), topic: text("topic"), note: text("note"), guests, starts: Number(form.get("start")) };
    setWorking(true);
    setProblem("");
    try {
      const id = await bookLive(details);
      onBooked(id, `Booked for ${dayOf(details.starts)}, ${timeOf(details.starts)}. Google is emailing the invite to ${[details.email, ...guests].join(", ")}.`);
    } catch (cause) {
      setProblem(messageOf(cause));
      setWorking(false);
      void reload(); // somebody may have become busy
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void send(new FormData(e.currentTarget));
      }}
      className="rounded-xl border border-line"
    >
      <div className="space-y-6 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            {isExpert ? "Candidate’s name" : "Your name"}
            <input name="name" required pattern=".*\S.*" title="Enter a name" maxLength={60} autoComplete="off" className={`${field} mt-1.5 font-normal`} />
          </label>
          <label className="text-sm font-medium">
            {isExpert ? "Candidate’s email" : "Your email"}
            <input name="email" type="email" required maxLength={254} autoComplete="off" readOnly={!isExpert} defaultValue={candidate} onBlur={(e) => setCandidate(e.currentTarget.validity.valid ? e.currentTarget.value.trim().toLowerCase() : "")} className={`${field} mt-1.5 font-normal`} />
          </label>
          <label className="text-sm font-medium sm:col-span-2">
            Topic
            <select name="topic" defaultValue={topic} className={`${field} mt-1.5 font-normal`}>
              {[MIXED, ...topics.map((t) => t.title)].map((title) => <option key={title}>{title}</option>)}
            </select>
          </label>
        </div>

        <DayPicker today={today} day={day} onPick={setDay} />

        <fieldset>
          <legend className="text-sm font-medium">Interviewer</legend>
          <div className="mt-1.5 grid gap-1.5">
            {interviewers.map((email) => (
              <label key={email} className={`${choice} block px-3.5 py-2.5 text-left! text-[15px] ${picked(email === interviewer)}`}>
                <input type="radio" name="interviewer" checked={email === interviewer} onChange={() => setChosen(email)} className="sr-only" />
                <span className="block break-all font-medium">{email}</span>
                <span className="mt-0.5 block text-sm"><FreeTimes person={people.find((p) => p.email === email)} hours={left} checking={loading} /></span>
              </label>
            ))}
          </div>
        </fieldset>

        {isExpert && <section aria-labelledby="invited">
          <h3 id="invited" className="text-sm font-medium">Also in the invite</h3>
          <ul className={others.length ? "mt-1.5 divide-y divide-line rounded-lg border border-line" : ""}>
            {others.map((email) => (
              <li key={email} className="flex items-center gap-3 py-2.5 pl-3.5 pr-2">
                <div className="min-w-0 flex-1 text-[15px]">
                  <p className="flex flex-wrap gap-x-2"><span className="break-all font-medium">{email}</span> <span className="text-muted">{email === candidate ? "Candidate" : "Guest"}</span></p>
                  <p className="mt-0.5 text-sm"><FreeTimes person={people.find((p) => p.email === email)} hours={left} checking={loading} /></p>
                </div>
                {guests.includes(email) && email !== candidate && (
                  <button type="button" aria-label={`Remove ${email}`} onClick={() => setGuests(guests.filter((g) => g !== email))} className={step}><X size={16} /></button>
                )}
              </li>
            ))}
          </ul>
          {hidden.length > 0 && (
            <p className="mt-2 text-sm leading-relaxed text-muted">
              To see when {hidden.map((p) => p.email).join(" and ")} {hidden.length > 1 ? "are" : "is"} free, ask them to share their Google Calendar with {interviewer}, as “See only free/busy”. You can send the invite without it.
            </p>
          )}
          {guests.length < MAX_GUESTS && <AddPerson known={known.filter((email) => ![interviewer, ...others].includes(email))} onAdd={(email) => setGuests([...new Set([...guests, email])])} />}
        </section>}

        <fieldset>
          <legend className="text-sm font-medium">Start time <span className="font-normal text-muted">({minutes} minutes, in your time zone)</span></legend>
          {error ? (
            <p role="alert" className="mt-2 text-[15px] text-hard">{error}</p>
          ) : loading ? (
            <p className="mt-2 text-[15px] text-muted">Checking calendars…</p>
          ) : !starts.length ? (
            <p className="mt-2 text-[15px] text-muted">No time on this day suits everyone. Try another day.</p>
          ) : (
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {starts.map((at) => (
                <label key={at} className={`${choice} py-2 text-[15px] tabular-nums ${picked(at === start)}`}>
                  <input type="radio" name="start" value={at} required checked={at === start} onChange={() => setStart(at)} className="sr-only" />
                  {timeOf(at)}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <label className="block text-sm font-medium">
          Note for the invite <span className="font-normal text-muted">(optional)</span>
          <textarea name="note" rows={2} maxLength={500} className="mt-1.5 block w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 text-[15px] font-normal leading-relaxed outline-none focus:border-accent" />
        </label>
        {problem && <p role="alert" className="text-[15px] text-hard">{problem}</p>}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-x-5 gap-y-3 border-t border-line px-5 py-4 sm:px-6">
        <p className="min-w-0 flex-1 basis-56 text-sm text-muted">Google emails the invite, with a Google Meet link, to everyone listed.{price > 0 && ` It costs ${price} points, taken when the invite is sent.`}</p>
        <button type="submit" disabled={working || !starts.length} className="flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90 disabled:cursor-default disabled:opacity-60 max-sm:w-full">
          {working ? <LoaderCircle size={16} aria-hidden className="motion-safe:animate-spin" /> : <Send size={16} aria-hidden />} {working ? "Sending…" : "Send the invite"}
        </button>
      </footer>
    </form>
  );
}
