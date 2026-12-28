"use client";

import { ArrowRight, BriefcaseBusiness, CalendarCheck, ChevronDown, Handshake, Layers, Lock, LockOpen, Pencil, Star, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { questions } from "@/content/curated-30";
import { getPlan, needs, type Feature } from "@/content/plans";
import { lessonsOf, topics, type Topic } from "@/content/curriculum";
import { collected, useBadges, type Badge } from "@/lib/badges";
import { average, isSkillInterview, useCandidate, type Interview } from "@/lib/interviews";
import { usePlan } from "@/lib/plan";
import { removeCall, setName, skillProgress, useProfile } from "@/lib/profile";
import { toggleTopic, useProgress } from "@/lib/progress";
import { channelNames, reminderDate } from "@/lib/reminders";
import { useHydrated } from "@/lib/store";
import { BadgeShelf, Medal } from "./badges";
import { MentorCallDialog } from "./mentor-call-dialog";
import { PlanGate } from "./plan";
import { PlansPage } from "./plans-page";
import { ActivityLog, CompletedInterviews, ProfileWeaknesses } from "./profile-record";
import { SkillInterviewDialog } from "./skill-interview-dialog";
import { TopicIcon } from "./topic-icon";

const primary = "flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90 max-sm:w-full";
const secondary = "flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line bg-bg px-4 text-[15px] font-medium hover:bg-raised max-sm:w-full";

/** The initials, in a ring with one piece for each badge. */
function Avatar({ initials, badges }: { initials: string; badges: Badge[] }) {
  const count = badges.filter(collected).length;
  return (
    <span aria-hidden className="relative grid size-20 shrink-0 place-items-center text-2xl font-semibold text-accent">
      <svg viewBox="0 0 80 80" fill="none" strokeWidth={5} className="absolute inset-0 -rotate-90">
        {badges.map((badge, i) => (
          <circle key={badge.id} cx={40} cy={40} r={37} pathLength={badges.length} strokeDasharray={`0.82 ${badges.length - 0.82}`} strokeDashoffset={-i - 0.09} className={`transition-colors duration-500 ${i < count ? "stroke-(--gold)" : "stroke-raised"}`} />
        ))}
      </svg>
      <span className="grid size-16 place-items-center rounded-full bg-accent-soft">{initials || <UserRound size={26} />}</span>
    </span>
  );
}

function ProfileHeader({ badges }: { badges: Badge[] }) {
  const { name } = useProfile();
  const [editing, setEditing] = useState(false);
  const initials = name.split(/\s+/).slice(0, 2).map((word) => [...word][0]).join("").toUpperCase();

  const save = (form: FormData) => {
    setName(String(form.get("name")));
    setEditing(false);
  };

  return (
    <header className="flex items-center gap-4 sm:gap-5">
      <Avatar initials={initials} badges={badges} />
      <div className="min-w-0 flex-1">
        {editing ? (
          <form action={save} className="flex flex-wrap items-center gap-2">
            <h1 className="sr-only">Profile</h1>
            <input name="name" defaultValue={name} autoFocus maxLength={60} autoComplete="name" aria-label="Your name" placeholder="Your name" className="h-10 min-w-0 flex-1 basis-48 rounded-lg border border-line bg-bg px-3.5 text-[15px] outline-none focus:border-accent sm:max-w-72" />
            <button type="submit" className="h-10 rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90">Save</button>
            <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-lg px-3 text-[15px] text-muted hover:bg-raised hover:text-text">Cancel</button>
          </form>
        ) : (
          <>
            <h1 className="break-words text-3xl font-semibold leading-tight tracking-tight">{name || "Your profile"}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]">
              <p className="tabular-nums text-muted">{badges.filter(collected).length} of {badges.length} badges collected</p>
              <button type="button" onClick={() => setEditing(true)} className="flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
                <Pencil size={13} aria-hidden /> {name ? "Edit name" : "Add your name"}
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}

/** The learner's plan on one line, which opens to show all of them. */
function PlanRow() {
  const { plan, ready } = usePlan();
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Plan" className="mt-6">
      <div className="flex h-12 items-center gap-3 rounded-xl border border-line bg-surface pl-4 pr-2 text-[15px]">
        <Layers size={17} aria-hidden className="shrink-0 text-accent" />
        {ready && (
          <p className="min-w-0 truncate text-muted">
            <span className="font-medium text-text">{plan.name}</span>
            <span className="max-sm:hidden"> · {plan.summary}</span>
          </p>
        )}
        <button type="button" aria-expanded={open} aria-controls="all-plans" onClick={() => setOpen(!open)} className="ml-auto flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 font-medium text-accent hover:bg-raised">
          {open ? "Hide plans" : "See all plans"}
          <ChevronDown size={16} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      <div id="all-plans" hidden={!open} className="pt-2">
        {open && <PlansPage />}
      </div>
    </section>
  );
}

function StarButton({ topic, on }: { topic: Topic; on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Star ${topic.name} to show it in your skills`}
      onClick={() => toggleTopic(topic.slug)}
      className={`grid size-10 shrink-0 place-items-center rounded-lg hover:bg-raised ${on ? "text-warn" : "text-faint hover:text-text"}`}
    >
      <Star size={20} fill={on ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

/** Something that a finished skill unlocks, on the plans that include it. */
function Reward({ icon: Icon, title, feature, unfinished, text, children }: { icon: LucideIcon; title: string; feature: Feature; unfinished: boolean; text: React.ReactNode; children?: React.ReactNode }) {
  const notInPlan = usePlan().locked(feature);
  const locked = unfinished || notInPlan;
  return (
    <div className="flex gap-3.5 px-5 py-5 sm:px-6">
      <span aria-hidden className={`relative grid size-11 shrink-0 place-items-center rounded-lg ${locked ? "bg-raised text-faint" : "bg-(--gold) text-(--on-gold)"}`}>
        <Icon size={21} />
        {locked && <span className="absolute -bottom-1.5 -right-1.5 grid size-5 place-items-center rounded-full border border-line bg-bg text-muted"><Lock size={11} strokeWidth={2.5} /></span>}
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <h4 className={`font-semibold leading-snug ${locked ? "text-muted" : ""}`}>{title}{locked && <span className="sr-only"> (locked)</span>}</h4>
        <div className="mb-3.5 mt-1 text-[15px] leading-snug text-muted last:mb-0">{text}</div>
        {notInPlan ? (
          <Link href="/plans" className="mt-auto text-[15px] font-medium text-accent hover:underline">Included in {getPlan(needs[feature]).name}</Link>
        ) : (
          children && <div className="mt-auto flex w-full flex-wrap items-center gap-x-4 gap-y-2.5">{children}</div>
        )}
      </div>
    </div>
  );
}

/** A call with a mentor: locked, ready to book, or already asked for. */
function IndustryTalk({ topic, locked, onBook }: { topic: Topic; locked: boolean; onBook: () => void }) {
  const call = useProfile().calls[topic.slug];
  const reward = { icon: Handshake, title: "Real Industry Talk", feature: "industryTalk", unfinished: locked } as const;

  if (locked || !call) {
    return (
      <Reward {...reward} text="A one-to-one call with a mentor about how this works in the industry.">
        {!locked && <button type="button" onClick={onBook} className={primary}>Book your talk</button>}
      </Reward>
    );
  }
  return (
    <Reward
      {...reward}
      icon={CalendarCheck}
      text={
        <>
          <p>Requested for {call.times.map(reminderDate).join(" or ")}.</p>
          <p className="mt-1 text-sm">
            Opened in {channelNames[call.channel]}.{" "}
            <button type="button" onClick={() => removeCall(topic.slug)} className="font-medium text-accent hover:underline">Undo if you did not send it</button>
          </p>
        </>
      }
    >
      <button type="button" onClick={onBook} className={secondary}>Change times</button>
    </Reward>
  );
}

/** Mate's interview on the skill: locked, ready to start, started, or finished. */
function MockInterview({ topic, locked, latest, onStart }: { topic: Topic; locked: boolean; latest?: Interview; onStart: () => void }) {
  const reward = { icon: BriefcaseBusiness, title: "Mock AI Interview", feature: "skillInterview", unfinished: locked } as const;

  if (locked || !latest) {
    const count = questions.filter((q) => q.topic === topic.slug).length;
    return (
      <Reward {...reward} text={`Mate interviews you out loud with ${count} ${topic.name} questions, and scores you.`}>
        {!locked && <button type="button" onClick={onStart} className={primary}>Start interview</button>}
      </Reward>
    );
  }
  if (!latest.finished) {
    return (
      <Reward {...reward} text={`${latest.answers.length} of ${latest.total} questions answered.`}>
        <Link href={`/interview/${latest.id}`} className={primary}>Continue interview</Link>
      </Reward>
    );
  }
  return (
    <Reward {...reward} text={latest.answers.length ? <>Your latest score is <span className="font-semibold tabular-nums text-text">{average(latest.answers)} out of 10</span>.</> : "You finished it without an answer."}>
      <Link href={`/interview/${latest.id}`} className={secondary}>See results</Link>
      <button type="button" onClick={onStart} className="text-[15px] font-medium text-accent hover:underline">Take it again</button>
    </Reward>
  );
}

/** One piece for each lesson, which fills when the lesson is completed. */
function LessonPath({ topic }: { topic: Topic }) {
  const { lessons: marks } = useProgress();
  const next = lessonsOf(topic).find((l) => !marks[l.id]);
  return (
    <ol className="mt-4 flex gap-1" aria-label={`${topic.name} lessons`}>
      {lessonsOf(topic).map((lesson) => (
        <li key={lesson.id} className="flex-1">
          <Link href={lesson.href} title={lesson.title} className="group block py-2">
            <span className={`block h-2.5 rounded-full transition-colors ${marks[lesson.id] ? "bg-accent" : lesson.id === next?.id ? "bg-raised ring-1 ring-accent" : "bg-raised group-hover:bg-line"}`} />
            <span className="sr-only">{lesson.title}{marks[lesson.id] && " (completed)"}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

type SkillCardProps = { topic: Topic; badge: Badge; starred: boolean; latest?: Interview; onBook: () => void; onStart: () => void };

function SkillCard({ topic, badge, starred, latest, onBook, onStart }: SkillCardProps) {
  const { done, total, percent, complete, next } = skillProgress(topic, useProgress().lessons);
  const left = total - done;
  const plan = usePlan();
  const open = [!plan.locked("industryTalk") && "Real Industry Talk", !plan.locked("skillInterview") && "Mock AI Interview"].filter(Boolean);
  const rewards = open.length === 2 ? "both" : `the ${open[0]}`;
  return (
    <li className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Medal badge={badge} size={64} />
          <div className="min-w-0 flex-1">
            <h3 className="text-balance text-lg font-semibold leading-snug"><Link href={`/${topic.slug}`} className="hover:underline">{topic.title}</Link></h3>
            <p className="mt-0.5 text-[15px] tabular-nums text-muted">{done} of {total} lessons completed</p>
          </div>
          <p className={`text-3xl font-semibold tabular-nums max-sm:hidden ${complete ? "text-done" : ""}`}>{percent}%</p>
          <div className="-mr-2 self-start sm:self-center"><StarButton topic={topic} on={starred} /></div>
        </div>
        <LessonPath topic={topic} />
        {next && (
          <Link href={next.href} className="group mt-2 inline-flex max-w-full items-center gap-1.5 text-[15px] font-medium text-accent hover:underline">
            <span className="truncate">{done ? "Continue" : "Start"}: {next.title}</span>
            <ArrowRight size={16} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      <p className={`flex items-center gap-2.5 border-t border-line px-5 py-2.5 text-[15px] font-medium sm:px-6 ${complete ? "bg-done-soft text-done" : "text-muted"}`}>
        {complete ? <LockOpen size={16} aria-hidden /> : <Lock size={16} aria-hidden />}
        {complete ? `Skill complete.${open.length ? ` You unlocked ${rewards}.` : ""}` : `Complete ${left} more ${left === 1 ? "lesson" : "lessons"} to ${open.length ? `unlock ${rewards}` : "finish this skill"}`}
      </p>
      <div className="grid divide-line border-t border-line max-md:divide-y md:grid-cols-2 md:divide-x">
        <IndustryTalk topic={topic} locked={!complete} onBook={onBook} />
        <MockInterview topic={topic} locked={!complete} latest={latest} onStart={onStart} />
      </div>
    </li>
  );
}

function MoreSkills({ list }: { list: Topic[] }) {
  const { lessons } = useProgress();
  return (
    <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line">
      {list.map((topic) => (
        <li key={topic.slug} className="flex items-center gap-4 py-2.5 pl-5 pr-3 sm:pl-6 sm:pr-4">
          <TopicIcon topic={topic.slug} size={19} />
          <Link href={`/${topic.slug}`} className="min-w-0 flex-1 text-[15px] font-medium hover:underline">{topic.title}</Link>
          <span className="text-sm tabular-nums text-muted">{skillProgress(topic, lessons).percent}%</span>
          <StarButton topic={topic} on={false} />
        </li>
      ))}
    </ul>
  );
}

export function Profile() {
  const { topics: starred, lessons } = useProgress();
  const hydrated = useHydrated();
  const { data: candidate, error, loading } = useCandidate();
  const interviews = candidate?.interviews ?? [];
  const badges = useBadges(interviews);
  const [booking, setBooking] = useState<{ topic: Topic; openedAt: number } | null>(null);
  const [starting, setStarting] = useState<Topic | null>(null);
  // A finished skill is always listed, so that its rewards can be found.
  const listed = (t: Topic) => Boolean(starred[t.slug]) || skillProgress(t, lessons).complete;
  const skills = topics.filter(listed);
  const others = topics.filter((t) => !listed(t));

  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <ProfileHeader badges={badges} />
      <PlanRow />

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">Badges</h2>
        <p className="mt-1.5 text-[15px] text-muted">Each badge fills up as you learn, and turns gold when you collect it.</p>
        <BadgeShelf badges={badges} serverOff={Boolean(error)} />
      </section>

      <PlanGate feature="weaknesses" title="See your weaknesses by topic" text="Every answer you missed in a mock interview is collected here, and Mate trains you on it." className="mt-12">
        <ProfileWeaknesses interviews={interviews} loading={loading} error={error} />
      </PlanGate>
      <CompletedInterviews interviews={interviews} loading={loading} error={error} />

      <section className="mt-12">
        <h2 className="text-xl font-semibold tracking-tight">Skills</h2>
        <p className="mt-1.5 text-[15px] text-muted">Complete every lesson in a skill to unlock the rewards your plan includes.</p>
        {/* Saved stars are only known in the browser, so nothing is listed until then. */}
        {hydrated && skills.length > 0 && (
          <ul className="mt-5 space-y-5">
            {skills.map((topic) => (
              <SkillCard
                key={topic.slug}
                topic={topic}
                badge={badges.find((b) => b.topic === topic.slug)!}
                starred={Boolean(starred[topic.slug])}
                latest={interviews.find((i) => isSkillInterview(i, topic))}
                onBook={() => setBooking({ topic, openedAt: Date.now() })}
                onStart={() => setStarting(topic)}
              />
            ))}
          </ul>
        )}
        {hydrated && skills.length === 0 && (
          <p className="mt-5 flex gap-3 rounded-xl border border-line bg-surface px-5 py-4 text-[15px]">
            <Star size={18} aria-hidden className="mt-0.5 shrink-0 text-faint" /> No skills yet. Star one below to track it here.
          </p>
        )}
      </section>

      {hydrated && others.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Add a skill</h2>
          <MoreSkills list={others} />
        </section>
      )}

      <PlanGate feature="activityLog" title="Look back at every conversation" text="The activity log keeps what you and Mate said in lessons, practice and interviews." className="mt-12">
        <ActivityLog />
      </PlanGate>

      <MentorCallDialog target={booking} onClose={() => setBooking(null)} />
      <SkillInterviewDialog topic={starting} candidate={candidate} onClose={() => setStarting(null)} />
    </div>
  );
}
