"use client";

import { ArrowRight, Clock } from "lucide-react";
import Link from "next/link";
import { getTopic, lessonsOf, type Level, type TopicSlug } from "@/content/curriculum";
import { toggleMark, useProgress } from "@/lib/progress";
import { Bar, DoneButton, LevelLabel } from "./ui";

const levels: Level[] = ["Basic", "Core", "Advanced"];

export function TopicProgressCard({ slug, minutes }: { slug: TopicSlug; minutes: number }) {
  const { lessons: marks } = useProgress();
  const lessons = lessonsOf(getTopic(slug)!);
  const done = lessons.filter((l) => marks[l.id]).length;
  const next = lessons.find((l) => !marks[l.id]);

  return (
    <section aria-label="Your progress" className="self-start rounded-xl border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between">
        <p className="text-3xl font-semibold tabular-nums">
          {done}
          <span className="text-lg font-normal text-faint"> / {lessons.length}</span>
        </p>
        <p className="text-sm text-muted">{minutes} min of reading</p>
      </div>
      <Bar value={done} total={lessons.length} label="Lessons completed" className="mt-4" />
      <dl className="mt-4 flex justify-between text-sm">
        {levels.map((level) => {
          const group = lessons.filter((l) => l.level === level);
          return (
            <div key={level}>
              <dt className="text-muted">{level}</dt>
              <dd className="mt-0.5 tabular-nums">{group.filter((l) => marks[l.id]).length} / {group.length}</dd>
            </div>
          );
        })}
      </dl>
      <Link href={(next ?? lessons[0]).href} className="mt-5 flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90">
        <span className="truncate">{!next ? "Read again from the start" : done ? `Continue: ${next.short}` : "Start reading"}</span>
        <ArrowRight size={17} className="shrink-0" aria-hidden />
      </Link>
    </section>
  );
}

export function LessonRows({ slug, minutes }: { slug: TopicSlug; minutes: Record<string, number> }) {
  const { lessons: marks } = useProgress();
  const topic = getTopic(slug)!;
  const refs = lessonsOf(topic);

  return topic.modules.map((module) => (
    <section key={module.title} className="mt-10">
      <h2 className="text-xl font-semibold tracking-tight">{module.title}</h2>
      <ol className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {module.lessons.map((l) => {
          const lesson = refs.find((r) => r.slug === l.slug)!;
          return (
            <li key={lesson.id} className="group relative flex items-center gap-4 p-4 hover:bg-raised/50 sm:gap-6 sm:px-6 sm:py-5">
              <DoneButton n={lesson.index + 1} done={Boolean(marks[lesson.id])} title={lesson.title} onToggle={() => toggleMark("lessons", lesson.id)} />
              <div className="min-w-0 flex-1">
                <h3 className="font-medium">
                  <Link href={lesson.href} className="after:absolute after:inset-0">{lesson.title}</Link>
                </h3>
                <p className="mt-1 text-[15px] text-muted">{lesson.summary}</p>
                <p className="mt-2.5 flex items-center gap-5 text-[13px] text-faint">
                  <LevelLabel level={lesson.level} />
                  <span className="flex items-center gap-1.5"><Clock size={14} aria-hidden /> {minutes[lesson.id]} min</span>
                </p>
              </div>
              <ArrowRight size={19} aria-hidden className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-text max-sm:hidden" />
            </li>
          );
        })}
      </ol>
    </section>
  ));
}
