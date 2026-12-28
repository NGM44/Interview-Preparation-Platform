"use client";

import { ArrowRight, AudioLines, BookOpen, BriefcaseBusiness, ChevronDown, ChevronRight, Dumbbell, Mic, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PASS_MARK } from "@/content/practice";
import { coverOf } from "@/lib/covers";
import { kinds, lengthOf, useSession, whenOf, type Kind, type SessionSummary } from "@/lib/evals";
import { average, dateOf, isWeak, titleOf, useSessionLog, WEAK_BELOW, type Answer, type Interview } from "@/lib/interviews";

const FIRST = 5;

const kindIcons: Record<Kind, LucideIcon> = { interview: BriefcaseBusiness, practice: AudioLines, lesson: BookOpen, chat: Mic };

const card = "mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface";
const countOf = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

function Section({ title, text, action, children }: { title: string; text: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-1.5 text-[15px] text-muted">{text}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

const Note = ({ children }: { children: React.ReactNode }) => <p className="mt-5 rounded-xl border border-line bg-surface px-5 py-4 text-[15px] text-muted">{children}</p>;
const Problem = ({ children }: { children: string }) => <p role="alert" className="mt-5 text-[15px] text-hard">{children}</p>;

function ShowAll({ total, what, onClick }: { total: number; what: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="mt-3 text-[15px] font-medium text-accent hover:underline">Show all {total} {what}</button>;
}

/** The weak answers on one topic, with links to where the site teaches it. */
function WeakTopic({ topic, answers }: { topic: string; answers: Answer[] }) {
  const worst = answers.reduce((a, b) => (b.score < a.score ? b : a));
  const cover = coverOf(worst);
  return (
    <li className="flex items-start gap-4 px-5 py-4 sm:px-6">
      <p className="w-14 shrink-0 text-lg font-semibold tabular-nums text-hard">{average(answers)}<span className="text-sm font-normal text-faint">/10</span></p>
      <div className="min-w-0 flex-1">
        <h3 className="break-words font-semibold leading-snug">{cover ? <Link href={cover.href} className="hover:text-accent">{topic}</Link> : topic}</h3>
        <p className="mt-0.5 text-[15px] leading-snug text-muted">{answers.length > 1 ? `Average of ${answers.length} weak answers. Lowest: ` : ""}{worst.question}</p>
        {cover && (
          <p className="mt-1.5 text-sm text-muted">
            <Link href={cover.href} className="font-medium text-accent hover:underline">{cover.action}</Link> in{" "}
            <Link href={cover.area.href} className="font-medium text-accent hover:underline">{cover.area.name}</Link>
          </p>
        )}
      </div>
    </li>
  );
}

type RecordProps = { interviews: Interview[]; loading: boolean; error: string };

/** What to work on, by the topics of the site: the weak answers of every interview that training has not fixed yet. */
export function ProfileWeaknesses({ interviews, loading, error }: RecordProps) {
  const [all, setAll] = useState(false);
  const answers = interviews.flatMap((i) => i.answers);
  const weak = answers.filter(isWeak);
  const topics = [...Map.groupBy(weak, (a) => coverOf(a)?.title ?? a.topic)]
    .map(([topic, own]) => ({ topic, own }))
    .toSorted((a, b) => b.own.length - a.own.length || average(a.own) - average(b.own));

  return (
    <Section
      title="Weaknesses"
      text={`Topics where you scored below ${WEAK_BELOW} out of 10 in a mock interview. An answer leaves when you reach ${PASS_MARK} in training.`}
      action={weak.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
          <Link href="/interview/weaknesses" className="text-[15px] font-medium text-accent hover:underline">See every answer</Link>
          <Link href="/interview/train/all" className="flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90">
            <Dumbbell size={17} aria-hidden /> Train on {countOf(weak.length, "answer")}
          </Link>
        </div>
      )}
    >
      {error ? (
        <Problem>{error}</Problem>
      ) : loading ? (
        <Note>Loading…</Note>
      ) : !answers.length ? (
        <Note>Nothing to show yet. <Link href="/interview" className="font-medium text-accent hover:underline">Take a mock interview</Link> to find out what to work on.</Note>
      ) : !weak.length ? (
        <Note>Nothing to work on right now. You have no weak answers left.</Note>
      ) : (
        <>
          <ul className={card}>{topics.slice(0, all ? undefined : FIRST).map(({ topic, own }) => <WeakTopic key={topic} topic={topic} answers={own} />)}</ul>
          {!all && topics.length > FIRST && <ShowAll total={topics.length} what="topics" onClick={() => setAll(true)} />}
        </>
      )}
    </Section>
  );
}

function CompletedInterview({ interview }: { interview: Interview }) {
  const { id, answers, total } = interview;
  const weak = answers.filter(isWeak).length;
  return (
    <li>
      <Link href={`/interview/${id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-raised sm:px-6">
        <span className="min-w-0 flex-1">
          <span className="block break-words font-semibold leading-snug">{titleOf(interview)}</span>
          <span className="mt-0.5 block text-sm text-muted">
            {dateOf(interview)}, {answers.length} of {total} answered{weak > 0 && <span className="text-warn">, {weak} to work on</span>}
          </span>
        </span>
        {answers.length > 0 ? (
          <span className="shrink-0 text-lg font-semibold tabular-nums">{average(answers)}<span className="text-sm font-normal text-faint">/10</span></span>
        ) : (
          <span className="shrink-0 text-sm text-muted">No answers</span>
        )}
        <ChevronRight size={18} aria-hidden className="shrink-0 text-faint" />
      </Link>
    </li>
  );
}

/** Every finished mock interview, newest first. When the server is off, the section above says so. */
export function CompletedInterviews({ interviews, loading, error }: RecordProps) {
  const [all, setAll] = useState(false);
  const finished = interviews.filter((i) => i.finished);
  const open = interviews.length - finished.length;
  if (error || loading) return null;
  return (
    <Section
      title="Completed interviews"
      text="Your finished mock interviews, with your score and every answer."
      action={open > 0 && (
        <Link href="/interview" className="flex items-center gap-1.5 text-[15px] font-medium text-accent hover:underline">{open} not finished yet <ArrowRight size={16} aria-hidden /></Link>
      )}
    >
      {finished.length ? (
        <>
          <ul className={card}>{finished.slice(0, all ? undefined : FIRST).map((i) => <CompletedInterview key={i.id} interview={i} />)}</ul>
          {!all && finished.length > FIRST && <ShowAll total={finished.length} what="interviews" onClick={() => setAll(true)} />}
        </>
      ) : (
        <Note>None yet.</Note>
      )}
    </Section>
  );
}

/** What was said in one session. Loaded when it is opened. */
function Conversation({ id }: { id: string }) {
  const { data: session, error, loading } = useSession(id);
  if (error) return <p role="alert" className="text-[15px] text-hard">{error}</p>;
  if (loading) return <p className="text-[15px] text-muted">Loading…</p>;
  if (!session) return <p className="text-[15px] text-muted">This session isn’t here any more.</p>;
  return (
    <ol className="max-h-112 space-y-3 overflow-y-auto overscroll-contain text-[15px] leading-relaxed">
      {session.turns.map((turn, n) => (
        <li key={n} className="space-y-3">
          {turn.heard && <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-raised px-3.5 py-2"><span className="sr-only">You: </span>{turn.heard}</p>}
          {turn.reply.trim() && <p><span className="sr-only">Mate: </span>{turn.reply}</p>}
        </li>
      ))}
    </ol>
  );
}

function LogEntry({ session }: { session: SessionSummary }) {
  const [open, setOpen] = useState(false);
  const Icon = kindIcons[session.kind];
  return (
    <li>
      <details className="group" onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-3.5 hover:bg-raised sm:px-6 [&::-webkit-details-marker]:hidden">
          <Icon size={19} aria-hidden className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1">
            <span className="block break-words font-medium leading-snug first-letter:uppercase">{session.title}</span>
            <span className="mt-0.5 block text-sm text-muted">{kinds[session.kind]}, {whenOf(session)}, {lengthOf(session)}</span>
          </span>
          <ChevronDown size={18} aria-hidden className="shrink-0 text-faint transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line bg-bg px-5 py-4 sm:px-6">{open && <Conversation id={session.id} />}</div>
      </details>
    </li>
  );
}

/** Every conversation with Mate: interviews, practice, lessons and the voice agent. Each one opens to show what was said. */
export function ActivityLog() {
  const { data, error, loading } = useSessionLog();
  const [all, setAll] = useState(false);
  const sessions = data ?? [];
  return (
    <Section title="Activity log" text="Every conversation you had with Mate, newest first. Open one to read it.">
      {error ? (
        <Problem>{error}</Problem>
      ) : loading ? (
        <Note>Loading…</Note>
      ) : !sessions.length ? (
        <Note>Nothing yet. Talk to Mate in a lesson, a practice or a mock interview, and it shows up here when you stop.</Note>
      ) : (
        <>
          <ul className={card}>{sessions.slice(0, all ? undefined : FIRST).map((s) => <LogEntry key={s.id} session={s} />)}</ul>
          {!all && sessions.length > FIRST && <ShowAll total={sessions.length} what="conversations" onClick={() => setAll(true)} />}
        </>
      )}
    </Section>
  );
}
