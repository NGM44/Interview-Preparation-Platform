"use client";

import { ArrowLeft, Bell, BellRing, ChevronRight, CircleCheck, CircleDashed, Mic, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CallResult } from "@/components/admin/call-view";
import { MockTable, ScoreChart } from "@/components/admin/score-chart";
import { ReminderDialog } from "@/components/admin/reminder-dialog";
import { Bar } from "@/components/ui";
import { questions } from "@/content/curated-30";
import { allLessons, getLesson } from "@/content/curriculum";
import { cohort, students, type Student } from "@/content/students";
import { channelNames, reminderDate, removeReminder, useReminders } from "@/lib/reminders";
import { byAttention, cohortStats, daysAgo, latestMock, overall, PASS_MARK, QUIET_DAYS, READY_STREAK, skills, statuses, statusOf, streak, weakestSkill, type Status } from "@/lib/students";

const statusInfo: Record<Status, { name: string; tone: string; Icon: typeof Bell }> = {
  quiet: { name: "Gone quiet", tone: "text-warn", Icon: TriangleAlert },
  new: { name: "Not started", tone: "text-muted", Icon: CircleDashed },
  practising: { name: "Practising", tone: "text-accent", Icon: Mic },
  ready: { name: "Ready", tone: "text-done", Icon: CircleCheck },
};

const sorted = [...students].sort(byAttention);
const stats = cohortStats(students);

function StatusLabel({ status }: { status: Status }) {
  const { name, tone, Icon } = statusInfo[status];
  return <span className={`flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium ${tone}`}><Icon size={14} aria-hidden /> {name}</span>;
}

// The open learner lives in the URL hash, so the browser's back button and shared links work.
const subscribeToHash = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
const useHash = () => useSyncExternalStore(subscribeToHash, () => window.location.hash.slice(1), () => "");

function CohortStats() {
  const tiles = [
    { label: "Ready for interviews", value: stats.ready, of: stats.total, note: `Cleared ${READY_STREAK} mocks in a row` },
    { label: "Gone quiet", value: stats.quiet, of: stats.total, note: `No mock for ${QUIET_DAYS} days or more` },
    { label: "Came back", value: stats.cameBack, of: stats.started, note: "Did a second mock after the first" },
    { label: "Redid a weak answer", value: stats.redoneThisWeek, of: stats.mocksThisWeek, note: "Of the mocks done this week" },
  ];
  return (
    <dl className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col bg-surface p-4 sm:p-5">
          <dt className="text-sm text-muted">{tile.label}</dt>
          <dd className="mt-1 text-3xl font-semibold">{tile.value}<span className="text-lg font-normal text-faint"> of {tile.of}</span></dd>
          <dd className="mt-1 text-[13px] leading-snug text-muted">{tile.note}</dd>
        </div>
      ))}
    </dl>
  );
}

function StudentList() {
  const [filter, setFilter] = useState<Status | null>(null);
  const reminders = useReminders();
  const chip = (on: boolean) => `h-8 rounded-full border px-3 text-[13px] ${on ? "border-accent bg-accent-soft text-text" : "border-line text-muted hover:text-text"}`;

  return (
    <section aria-label="All students" className="mt-7">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className={chip(!filter)}>All {students.length}</button>
        {statuses.map((s) => (
          <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(filter === s ? null : s)} className={chip(filter === s)}>
            {statusInfo[s].name} {students.filter((student) => statusOf(student) === s).length}
          </button>
        ))}
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
        <table className="w-full text-left text-[15px]">
          <thead className="text-[13px] text-muted max-md:sr-only">
            <tr>
              <th scope="col" className="py-2.5 pl-4 font-normal sm:pl-5">Student</th>
              <th scope="col" className="px-3 font-normal">Status</th>
              <th scope="col" className="px-3 font-normal max-md:hidden">Latest score</th>
              <th scope="col" className="px-3 font-normal max-lg:hidden">Weakest skill</th>
              <th scope="col" className="pr-4 sm:pr-5"><span className="sr-only">Details</span></th>
            </tr>
          </thead>
          <tbody>
            {sorted.filter((s) => !filter || statusOf(s) === filter).map((student) => {
              const last = latestMock(student);
              const reminded = reminders.some((r) => r.student === student.id);
              return (
                <tr key={student.id} className="relative border-t border-line hover:bg-raised/60 max-md:first:border-t-0">
                  <td className="py-3 pl-4 sm:pl-5">
                    <span className="flex items-center gap-1.5 font-medium">
                      {student.name}
                      {reminded && <BellRing size={13} className="shrink-0 text-faint" role="img" aria-label="Reminded" />}
                    </span>
                    <span className="mt-0.5 block text-[13px] text-muted">{student.background}</span>
                  </td>
                  <td className="px-3">
                    <StatusLabel status={statusOf(student)} />
                    <span className="mt-0.5 block text-[13px] text-muted">{last ? `Mock ${daysAgo(last.daysAgo)}` : `Joined ${daysAgo(student.enrolledDaysAgo)}`}</span>
                  </td>
                  <td className="px-3 tabular-nums max-md:hidden">{last ? <>{overall(last).toFixed(1)}<span className="text-faint"> / 10</span></> : <span className="text-faint">None yet</span>}</td>
                  <td className="px-3 max-lg:hidden">{last ? weakestSkill(last).name : <span className="text-faint">None yet</span>}</td>
                  <td className="pr-4 text-right sm:pr-5">
                    {/* Stretched over the row, so a click anywhere on it opens the student. */}
                    <a href={`#${student.id}`} aria-label={`Details for ${student.name}`} className="inline-flex h-9 items-center gap-1 rounded-lg border border-line bg-bg px-3 text-sm font-medium after:absolute after:inset-0 hover:bg-raised max-sm:border-0 max-sm:bg-transparent max-sm:px-0">
                      <span className="max-sm:hidden">Details</span> <ChevronRight size={15} aria-hidden className="text-faint" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** One sentence that answers "how are they doing?". */
function summary(student: Student) {
  const last = latestMock(student);
  if (!last) return `Joined ${daysAgo(student.enrolledDaysAgo)} and has not done a mock yet.`;
  const row = streak(student);
  if (statusOf(student) === "ready") return `Has cleared ${row} mocks in a row. The next step is a live mock with a mentor.`;
  const [before, now] = [overall(student.mocks[0]).toFixed(1), overall(last).toFixed(1)];
  const change = student.mocks.length > 1 ? ` Overall score went from ${before} to ${now}.` : "";
  return `Last mock was ${daysAgo(last.daysAgo)}.${change} Needs ${READY_STREAK} cleared in a row and has ${row}. Weakest skill is ${weakestSkill(last).name.toLowerCase()}.`;
}

const sectionTitle = "font-semibold";

function Skills({ student }: { student: Student }) {
  const last = latestMock(student)!;
  const first = student.mocks[0];
  const weakest = weakestSkill(last);
  return (
    <section>
      <h2 className={sectionTitle}>Skills in the latest mock</h2>
      <p className="mt-1 text-[13px] text-muted">Out of 10. The line marks the pass score, {PASS_MARK}.</p>
      <dl className="mt-4 space-y-4">
        {skills.map((s) => {
          const change = last.scores[s.key] - first.scores[s.key];
          return (
            <div key={s.key}>
              <dt className="flex justify-between gap-3 text-[15px]">
                <span>{s.name}{s === weakest && last.scores[s.key] < PASS_MARK && <span className="ml-2 text-[13px] text-warn">Weakest</span>}</span>
                <span className="font-semibold tabular-nums">{last.scores[s.key]}</span>
              </dt>
              <dd className="mt-1.5">
                <div className="relative">
                  <Bar value={last.scores[s.key]} total={10} label={`${s.name} score`} />
                  <span aria-hidden className="absolute -inset-y-1 w-0.5 bg-muted" style={{ left: `${PASS_MARK * 10}%` }} />
                </div>
                {student.mocks.length > 1 && (
                  <p className="mt-1.5 text-[13px] text-muted">{change === 0 ? "Same as the first mock" : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} since the first mock`}</p>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

function WeakAnswer({ weak }: { weak: NonNullable<Student["weak"]> }) {
  const question = questions.find((q) => q.id === weak.question)!;
  const lesson = getLesson(question.lesson)!;
  return (
    <section className="border-t border-line p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={sectionTitle}>Weakest answer in the latest mock</h2>
        <p className={`text-sm font-medium ${weak.redo === undefined ? "text-warn" : "text-done"}`}>
          {weak.redo === undefined ? `Scored ${weak.score}, not redone yet` : `Redone, from ${weak.score} to ${weak.redo}`}
        </p>
      </div>
      <p className="mt-3 text-[17px] font-medium leading-snug">{question.question}</p>
      <dl className="mt-4 grid gap-4 text-[15px] leading-relaxed sm:grid-cols-2 sm:gap-8">
        <div><dt className="text-[13px] text-muted">What they said</dt><dd className="mt-0.5">“{weak.said}”</dd></div>
        <div><dt className="text-[13px] text-muted">What was missing</dt><dd className="mt-0.5 first-letter:uppercase">{weak.missing}.</dd></div>
      </dl>
      <Link href={lesson.href} className="mt-4 inline-flex items-center gap-1 text-[15px] font-medium text-accent hover:underline">Lesson that covers it: {lesson.title} <ChevronRight size={16} aria-hidden /></Link>
    </section>
  );
}

function StudentDetail({ student, onRemind }: { student: Student; onRemind: () => void }) {
  const reminders = useReminders().filter((r) => r.student === student.id);
  const last = latestMock(student);
  const reading = [
    { name: "Lessons read", done: student.lessonsDone, total: allLessons.length },
    { name: "Curated 30 questions", done: student.questionsDone, total: questions.length },
  ];

  return (
    <article aria-labelledby="student-name" className="overflow-hidden rounded-xl border border-line">
      <header className="flex flex-wrap items-start gap-x-6 gap-y-4 border-b border-line bg-surface p-5 sm:p-6">
        <div className="min-w-0 flex-1 basis-72">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 id="student-name" tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">{student.name}</h1>
            <StatusLabel status={statusOf(student)} />
          </div>
          <p className="mt-0.5 text-sm text-muted">{student.background}</p>
          <p className="mt-3 text-[15px] leading-relaxed">{summary(student)}</p>
        </div>
        <button type="button" onClick={onRemind} className="flex h-10 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90 max-sm:w-full">
          <Bell size={16} aria-hidden /> Send reminder
        </button>
      </header>

      {last ? (
        <div className="grid gap-x-10 gap-y-9 p-5 sm:p-6 xl:grid-cols-[minmax(0,1fr)_16rem]">
          <section className="min-w-0">
            <h2 className={sectionTitle}>Overall score by mock</h2>
            <p className="mb-5 mt-1 text-[13px] text-muted">Average of four skills, out of 10. Latest is {overall(last).toFixed(1)}.</p>
            <ScoreChart mocks={student.mocks} />
          </section>
          <Skills student={student} />
          <MockTable mocks={student.mocks} />
        </div>
      ) : (
        <p className="p-5 text-[15px] leading-relaxed text-muted sm:p-6">Scores appear here after the first mock. The “First mock” reminder asks one easy question to get {student.name.split(" ")[0]} started.</p>
      )}

      {student.weak && <WeakAnswer weak={student.weak} />}

      <div className="grid gap-8 border-t border-line p-5 sm:grid-cols-2 sm:p-6">
        <section>
          <h2 className={sectionTitle}>Reading and questions</h2>
          <div className="mt-4 space-y-4">
            {reading.map((r) => (
              <div key={r.name}>
                <p className="mb-2 flex justify-between text-[15px]"><span>{r.name}</span><span className="tabular-nums text-muted">{r.done} / {r.total}</span></p>
                <Bar value={r.done} total={r.total} label={r.name} />
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2 className={sectionTitle}>Reminders</h2>
          {reminders.length === 0 ? (
            <p className="mt-3 text-[15px] text-muted">None yet.</p>
          ) : (
            <ul className="mt-2">
              {reminders.map((r) => (
                <li key={r.at} className="flex items-start gap-2 border-t border-line py-2 first:border-t-0">
                  <div className="min-w-0 flex-1 text-[15px]">
                    {r.template}
                    <p className="text-[13px] text-muted">{channelNames[r.channel]}, {reminderDate(r.at)}</p>
                    {r.callId && <CallResult id={r.callId} />}
                  </div>
                  <button type="button" onClick={() => removeReminder(r.at)} aria-label={`Remove ${r.template} reminder from ${reminderDate(r.at)}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-faint hover:bg-raised hover:text-text"><X size={15} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </article>
  );
}

export function StudentDashboard() {
  const hash = useHash();
  const [target, setTarget] = useState<{ student: Student; openedAt: number } | null>(null);
  const student = students.find((s) => s.id === hash);

  useEffect(() => {
    if (!student) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("student-name")?.focus({ preventScroll: true }); // the link that was clicked is hidden now
  }, [student]);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8 sm:pt-10">
      {/* Hidden, not removed, so the filter is still set after going back. */}
      <div className={student ? "hidden" : ""}>
        <h1 className="text-3xl font-semibold tracking-tight">Students</h1>
        <p className="mt-2 text-muted">{cohort.name}. Interviews open in {cohort.interviewsInDays} days. <span className="text-warn">Sample data: these learners are made up.</span></p>
        <CohortStats />
        <StudentList />
      </div>
      {student && (
        <>
          <a href="#" className="mb-4 flex w-fit items-center gap-1.5 text-[15px] font-medium text-accent hover:underline"><ArrowLeft size={16} aria-hidden /> All students</a>
          <StudentDetail key={student.id} student={student} onRemind={() => setTarget({ student, openedAt: Date.now() })} />
        </>
      )}
      <ReminderDialog target={target} onClose={() => setTarget(null)} />
    </div>
  );
}
