"use client";

import { ArrowRight, AudioLines, BriefcaseBusiness, Star } from "lucide-react";
import Link from "next/link";
import { allLessons, getLesson, getTopic, lessonsOf, topics } from "@/content/curriculum";
import { questions } from "@/content/curated-30";
import { curated30, curatedLists } from "@/content/curated-lists";
import { toggleTopic, useProgress } from "@/lib/progress";
import { CuratedCards } from "./curated-cards";
import { PracticeLock } from "./practice";
import { TopicIcon } from "./topic-icon";
import { Bar, LevelLabel } from "./ui";

export function ContinueCard() {
  const { lessons, last } = useProgress();
  const lastLesson = last ? getLesson(last) : undefined;
  // Resume the open lesson, else the next unread one in that topic, else anywhere.
  const next =
    lastLesson && !lessons[lastLesson.id]
      ? lastLesson
      : (allLessons.find((l) => l.topic === lastLesson?.topic && !lessons[l.id]) ?? allLessons.find((l) => !lessons[l.id]));
  if (!next) return null;

  return (
    <Link href={next.href} className="group mt-8 flex items-center gap-4 rounded-xl bg-accent px-5 py-4 text-on-accent hover:opacity-95 sm:max-w-xl">
      <span className="min-w-0 flex-1">
        <span className="block text-sm opacity-85">{lastLesson ? "Continue reading" : "Start with the first lesson"}, {getTopic(next.topic)?.name} {next.index + 1}</span>
        <span className="mt-0.5 block truncate text-[17px] font-semibold">{next.title}</span>
      </span>
      <ArrowRight size={20} aria-hidden className="shrink-0 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export function MockInterviewCard() {
  return (
    <section className="group relative mt-10 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-xl border border-line bg-surface p-5 hover:border-faint sm:p-6">
      <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><BriefcaseBusiness size={22} aria-hidden /></span>
      <div className="min-w-0 flex-1 basis-56">
        <h2 className="text-lg font-semibold"><Link href="/interview" className="after:absolute after:inset-0">Mock AI Interview</Link></h2>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">Upload a job description. Mate interviews you out loud for that job, and you see your scores at the end.</p>
      </div>
      <ArrowRight size={20} aria-hidden className="shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
    </section>
  );
}

export function TopicCards({ minutes }: { minutes: Record<string, number> }) {
  const { lessons: marks, topics: starred } = useProgress();
  return (
    <ul className="mt-5 grid gap-4 md:grid-cols-3">
      {topics.map((topic) => {
        const lessons = lessonsOf(topic);
        const done = lessons.filter((l) => marks[l.id]).length;
        return (
          <li key={topic.slug} className="relative flex flex-col rounded-xl border border-line bg-surface p-5 hover:border-faint">
            <TopicIcon topic={topic.slug} size={24} />
            <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
              <Link href={`/practice/${topic.slug}`} className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-bg px-2.5 text-[13px] font-medium hover:bg-raised">
                <AudioLines size={15} aria-hidden className="text-accent" />
                {/* Three narrow cards in a row only have room for the first word. */}
                <span>Practice<span className="md:max-xl:sr-only"> with Mate</span><span className="sr-only">: {topic.name}</span></span>
                <PracticeLock slug={topic.slug} />
              </Link>
              <button
                type="button"
                aria-pressed={Boolean(starred[topic.slug])}
                aria-label={`Star ${topic.name} to show it in the menu`}
                onClick={() => toggleTopic(topic.slug)}
                className={`grid size-10 place-items-center rounded-lg hover:bg-raised ${starred[topic.slug] ? "text-warn" : "text-faint hover:text-text"}`}
              >
                <Star size={20} fill={starred[topic.slug] ? "currentColor" : "none"} aria-hidden />
              </button>
            </div>
            <h3 className="mt-4 text-lg font-semibold"><Link href={`/${topic.slug}`} className="after:absolute after:inset-0">{topic.name}</Link></h3>
            <p className="mb-6 mt-1.5 text-[15px] leading-relaxed text-muted">{topic.tagline}</p>
            <p className="mb-2.5 mt-auto flex justify-between text-[13px] tabular-nums text-muted">
              <span>{lessons.length} lessons, {minutes[topic.slug]} min</span>
              <span>{done} / {lessons.length}</span>
            </p>
            <Bar value={done} total={lessons.length} label={`${topic.name} lessons completed`} />
          </li>
        );
      })}
    </ul>
  );
}

/** Curated 30 with a question from each topic, then the other lists. */
export function CuratedPreview() {
  const { questions: marks } = useProgress();
  const done = questions.filter((q) => marks[q.id]).length;
  const sample = topics.map((t) => questions.find((q) => q.topic === t.slug && !marks[q.id]) ?? questions.find((q) => q.topic === t.slug)!);

  return (
    <>
      <section className="mt-5 overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-line bg-bg text-xl font-bold tracking-tight">30</span>
          <div className="min-w-56 flex-1">
            <h3 className="text-lg font-semibold">{curated30.name}</h3>
            <p className="mt-1 text-[15px] text-muted">{curated30.summary}</p>
          </div>
          <Link href="/curated-30" className="flex h-10 items-center gap-2 rounded-lg border border-line bg-bg px-4 text-[15px] font-medium hover:bg-raised">
            Open the list <span className="font-normal tabular-nums text-faint">{done}/{questions.length}</span>
          </Link>
        </div>
        <ul>
          {sample.map((q) => (
            <li key={q.id} className="border-t border-line">
              <Link href={`/curated-30#${q.id}`} className="flex items-center gap-4 px-5 py-3.5 text-[15px] hover:bg-raised/50 sm:px-6">
                <TopicIcon topic={q.topic} size={17} />
                <span className="min-w-0 flex-1">{q.question}</span>
                <span className="text-[13px]"><LevelLabel level={q.level} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <CuratedCards lists={curatedLists.filter((l) => l !== curated30)} className="mt-4 md:grid-cols-3" />
    </>
  );
}
