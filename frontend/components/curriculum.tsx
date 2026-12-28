"use client";

import { BookOpenText, Check, Clock } from "lucide-react";
import Link from "next/link";
import { getTopic, lessonsOf, topics, type LessonRef, type TopicSlug } from "@/content/curriculum";
import type { Heading } from "@/lib/content";
import { useProgress } from "@/lib/progress";
import { coverColor, SubjectCover } from "./subject-cover";
import { TopicIcon } from "./topic-icon";
import { Bar, LevelLabel } from "./ui";

export type LessonSources = Record<string, { headings: Heading[]; minutes: number }>;

export function SubjectGrid({ minutes }: { minutes: Record<string, number> }) {
  const { lessons: marks } = useProgress();
  return (
    <ul className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {topics.map((topic) => {
        const lessons = lessonsOf(topic);
        const done = lessons.filter((l) => marks[l.id]).length;
        return (
          <li key={topic.slug} className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors focus-within:border-accent hover:border-faint">
            <SubjectCover topic={topic.slug} className="aspect-[2/1]" />
            <div className="flex flex-1 flex-col p-5">
              <h2 className="text-balance text-lg font-semibold leading-snug">
                <Link href={`/curriculum/${topic.slug}`} className="after:absolute after:inset-0">{topic.title}</Link>
              </h2>
              <p className="mb-6 mt-1.5 text-[15px] leading-relaxed text-muted">{topic.tagline}</p>
              <p className="mb-2.5 mt-auto flex justify-between text-[13px] tabular-nums text-muted">
                <span>{lessons.length} lessons, {minutes[topic.slug]} min</span>
                <span>{done} / {lessons.length}</span>
              </p>
              <Bar value={done} total={lessons.length} label={`${topic.title} lessons completed`} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function LessonCard({ lesson, source, done, next }: { lesson: LessonRef; source: LessonSources[string]; done: boolean; next: boolean }) {
  const sections = source.headings.filter((h) => h.text !== "Further reading");
  return (
    <li className="relative flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-faint sm:flex-row sm:items-center sm:gap-6 sm:p-5">
      <div className="flex min-w-0 flex-1 gap-4">
        <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${done ? "bg-done-soft text-done" : "bg-accent-soft text-accent"}`}>
          {done ? <Check size={21} strokeWidth={2.5} aria-hidden /> : <BookOpenText size={21} aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-semibold leading-snug">
            Lesson {lesson.index + 1}. {lesson.title}
            {done && <span className="sr-only"> (completed)</span>}
          </h3>
          <p className="mt-1 text-[15px] leading-relaxed text-muted">{lesson.summary}</p>
          <p className="mt-2.5 flex items-center gap-5 text-[13px] text-muted">
            <LevelLabel level={lesson.level} />
            <span className="flex items-center gap-1.5"><Clock size={14} aria-hidden /> {source.minutes} min read</span>
          </p>
          <ul aria-label="Sections in this lesson" className="mt-3.5 flex flex-wrap gap-2">
            {sections.map((section) => (
              <li key={section.id}>
                <Link href={`${lesson.href}#${section.id}`} className="relative z-10 block rounded-full bg-raised px-3 py-1.5 text-[13px] leading-snug text-muted transition-colors hover:bg-accent-soft hover:text-text">
                  {section.text}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* Stretched over the card, so a click anywhere but a section opens the lesson. */}
      <Link
        href={lesson.href}
        aria-label={`${done ? "Read again" : "Read"}: ${lesson.title}`}
        className={`flex h-10 shrink-0 items-center justify-center rounded-lg px-5 text-[15px] font-medium after:absolute after:inset-0 after:rounded-xl max-sm:w-full ${
          next ? "bg-accent text-on-accent" : "border border-line bg-bg hover:bg-raised"
        }`}
      >
        {done ? "Read again" : "Read"}
      </Link>
    </li>
  );
}

export function SubjectPanel({ slug, sources }: { slug: TopicSlug; sources: LessonSources }) {
  const { lessons: marks } = useProgress();
  const topic = getTopic(slug)!;
  const lessons = lessonsOf(topic);
  const done = lessons.filter((l) => marks[l.id]).length;
  const next = lessons.find((l) => !marks[l.id]);

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-line">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-4 border-b border-line bg-surface p-4 sm:px-6 sm:py-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl text-white" style={{ background: coverColor(slug) }}>
          <TopicIcon topic={slug} size={23} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-balance text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{topic.title}</h1>
          <p className="mt-1 text-[15px] text-muted">{topic.tagline}</p>
        </div>
        <div className="w-full sm:w-44">
          <p className="mb-2 text-[13px] tabular-nums text-muted">{done} of {lessons.length} lessons done</p>
          <Bar value={done} total={lessons.length} label="Lessons completed" />
        </div>
      </header>

      <div className="space-y-8 p-4 sm:p-6">
        {topic.modules.map((module) => (
          <section key={module.title}>
            <h2 className="font-medium text-muted">{module.title}</h2>
            <ol className="mt-3 space-y-4">
              {module.lessons.map(({ slug: lessonSlug }) => {
                const lesson = lessons.find((l) => l.slug === lessonSlug)!;
                return <LessonCard key={lesson.id} lesson={lesson} source={sources[lesson.id]} done={Boolean(marks[lesson.id])} next={lesson.id === next?.id} />;
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
