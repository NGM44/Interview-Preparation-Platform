"use client";

import { Plus, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getTopic } from "@/content/curriculum";
import type { Expert } from "@/content/experts";
import { livePoints } from "@/content/plans";
import { collected, useBadges } from "@/lib/badges";
import { addInterviewerHref, dayOf, deleteLive, removeInterviewer, timeOf, useLive, type LiveInterview } from "@/lib/live";
import { refundPoints, spendPoints, spentOn, usePoints } from "@/lib/points";
import { messageOf } from "@/lib/server";
import { useHydrated } from "@/lib/store";
import { BookingForm } from "./booking-form";
import { Experts } from "./experts";
import { Peers } from "./peers";

const primary = "inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90";

/** What the points for an interview are kept under. */
const purchase = (id: string) => `live:${id}`;

/** Whoever was picked to book: an expert, or another student. */
type Partner = Pick<Expert, "id" | "name" | "topic" | "open" | "email">;

/** What is still missing before Google can send invites. */
function ConnectGoogle({ setup }: { setup: boolean }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{setup ? "Set up Google Calendar" : "Add the first interviewer"}</h2>
      {setup ? (
        <p className="mt-2 leading-relaxed text-muted">
          Interviews are booked in the interviewer’s Google Calendar. Fill in <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> in <code>backend/.env</code>, then restart the server on port 8001. The steps are in the README, under “Live Mock Interview”.
        </p>
      ) : (
        <>
          <p className="mt-2 leading-relaxed text-muted">Interviews are booked in the interviewer’s Google Calendar. They sign in to Google once, on this computer, and tick both calendar boxes. You can add more people later, and pick one for each interview.</p>
          <a href={addInterviewerHref()} className={`${primary} mt-4`}><Plus size={16} aria-hidden /> Add an interviewer</a>
        </>
      )}
    </section>
  );
}

/** Everyone who can be picked for an interview. */
function Interviewers({ emails, onChange }: { emails: string[]; onChange: () => Promise<void> }) {
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState("");

  async function remove(email: string) {
    if (!window.confirm(`Remove ${email} from the interviewers? To add them again, they have to sign in to Google.`)) return;
    setWorking(email);
    setProblem("");
    try {
      await removeInterviewer(email);
      await onChange();
    } catch (cause) {
      setProblem(messageOf(cause));
    }
    setWorking("");
  }

  return (
    <section>
      <h2 className="text-lg font-semibold">Interviewers</h2>
      {problem && <p role="alert" className="mt-2 text-[15px] text-hard">{problem}</p>}
      <ul className="mt-1 divide-y divide-line">
        {emails.map((email) => (
          <li key={email} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 break-all text-[15px]">{email}</span>
            <button type="button" disabled={working === email} onClick={() => remove(email)} aria-label={`Remove ${email}`} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text disabled:opacity-40"><X size={16} /></button>
          </li>
        ))}
      </ul>
      <a href={addInterviewerHref()} className="mt-2 inline-flex h-10 items-center gap-1.5 rounded-lg border border-line px-3.5 text-[15px] font-medium hover:bg-raised"><Plus size={16} aria-hidden /> Add an interviewer</a>
      <p className="mt-2 text-sm leading-relaxed text-muted">They sign in to Google on this computer, and tick both calendar boxes.</p>
    </section>
  );
}

function Booked({ interviews, onChange }: { interviews: LiveInterview[]; onChange: () => Promise<void> }) {
  const [now] = useState(() => Date.now() / 1000);
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState("");
  const past = interviews.filter((i) => i.ends <= now).toReversed();

  async function remove({ id, name, ends }: LiveInterview) {
    const paid = spentOn(purchase(id));
    if (ends > now && !window.confirm(`Cancel the interview with ${name}? Google emails everyone in the invite.${paid ? ` You get your ${paid} points back.` : ""}`)) return;
    setWorking(id);
    setProblem("");
    try {
      await deleteLive(id);
      if (ends > now) refundPoints(purchase(id));
      await onChange();
    } catch (cause) {
      setProblem(messageOf(cause));
    }
    setWorking("");
  }

  const row = (interview: LiveInterview) => {
    const { id, name, topic, interviewer, guests, starts, ends, link } = interview;
    const over = ends <= now;
    return (
      <li key={id} className="py-4">
        <p className="break-words font-medium leading-snug">{name}</p>
        <p className="mt-0.5 text-[15px] tabular-nums">{dayOf(starts)}, {timeOf(starts)} to {timeOf(ends)}</p>
        <p className="mt-0.5 break-words text-sm text-muted">{topic}. Interviewer: {interviewer}. Invited: {guests.join(", ")}</p>
        <div className="mt-2.5 flex items-center gap-4">
          {!over && <a href={link} target="_blank" rel="noreferrer" className={primary}><Video size={16} aria-hidden /> Join on Google Meet</a>}
          <button type="button" disabled={working === id} onClick={() => remove(interview)} aria-label={`${over ? "Remove" : "Cancel"} the interview with ${name}`} className="text-sm font-medium text-muted underline underline-offset-4 hover:text-text disabled:opacity-60">
            {over ? "Remove" : working === id ? "Cancelling…" : "Cancel"}
          </button>
        </div>
      </li>
    );
  };

  return (
    <section>
      <h2 className="text-lg font-semibold">Booked interviews</h2>
      {problem && <p role="alert" className="mt-2 text-[15px] text-hard">{problem}</p>}
      {interviews.length === past.length && <p className="mt-2 text-[15px] text-muted">None yet.</p>}
      <ul className="divide-y divide-line">{interviews.filter((i) => i.ends > now).map(row)}</ul>
      {past.length > 0 && (
        <>
          <h2 className="mt-7 text-lg font-semibold">Past interviews</h2>
          <ul className="divide-y divide-line">{past.map(row)}</ul>
        </>
      )}
    </section>
  );
}

/** The form for whoever was picked. The page moves to it when it opens. */
function Booking({ partner, onClose, children }: { partner: Partner; onClose: () => void; children: React.ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView();
  }, []);
  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-center gap-3">
        <h2 ref={heading} tabIndex={-1} className="min-w-0 flex-1 text-xl font-semibold tracking-tight outline-none">Mock interview with {partner.name}</h2>
        <button type="button" onClick={onClose} aria-label="Close the form" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text"><X size={18} /></button>
      </div>
      {children}
    </section>
  );
}

/** The experts and the other students, booking an interview with one of them on Google Meet, and the interviews that are booked. */
export function LiveHome() {
  const hydrated = useHydrated();
  const { data, error, loading, reload } = useLive();
  const badges = useBadges();
  const points = usePoints();
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState<Partner | null>(null);

  if (error) return <p role="alert" className="mt-9 text-hard">{error}</p>;
  if (loading || !hydrated) return <p className="mt-9 text-muted">Loading…</p>;
  if (!data) return <p role="alert" className="mt-9 text-hard">The server is running an older version. Restart it, then try again.</p>;

  const { user, setup, interviewers, minutes, interviews } = data;
  const isExpert = user.role === "expert";
  const anyone = !setup && interviewers.length > 0;
  const canBook = ({ email }: Pick<Partner, "email">) => anyone && (!email || interviewers.includes(email));

  const badgeOf = ({ topic }: Partner) => badges.find((b) => b.topic === topic)!;
  const isOpen = (partner: Partner) => partner.open || collected(badgeOf(partner));
  const price = !picked || isOpen(picked) ? 0 : livePoints;
  // The points may have been spent in another tab since the expert was picked.
  const booking = picked && canBook(picked) && points >= price ? picked : null;
  const pick = (partner: Partner) => {
    setMessage("");
    setPicked(partner);
  };
  return (
    <>
      <p role="status" className={message ? "mb-7 rounded-lg bg-done-soft px-4 py-3 text-[15px] text-done" : ""}>{message}</p>
      <Experts
        badgeOf={badgeOf}
        isOpen={isOpen}
        canBook={canBook}
        onPick={pick}
      />
      <div className="mt-8">
        <Peers canBook={canBook} onPick={(peer) => pick({ ...peer, open: true })} />
      </div>
      <div className="mt-12 grid items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {booking && (
          <Booking key={booking.id} partner={booking} onClose={() => setPicked(null)}>
            <BookingForm
              user={user}
              interviewers={booking.email ? [booking.email] : interviewers}
              minutes={minutes}
              known={[...new Set(interviews.flatMap((i) => i.guests))]}
              topic={getTopic(booking.topic)!.title}
              price={price}
              onBooked={(id, text) => {
                if (price) spendPoints(purchase(id), price);
                setMessage(text);
                setPicked(null);
                void reload();
                window.scrollTo({ top: 0 });
              }}
            />
          </Booking>
        )}
        {!anyone && (isExpert ? <ConnectGoogle setup={setup} /> : <p className="text-muted">There is no interviewer to book yet. Come back later.</p>)}
        <div className="min-w-0 space-y-9">
          <Booked interviews={interviews} onChange={reload} />
          {anyone && isExpert && <Interviewers emails={interviewers} onChange={reload} />}
        </div>
      </div>
    </>
  );
}
