"use client";

import { ArrowLeft, ArrowRight, Check, List } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { LessonRef } from "@/content/curriculum";
import type { Lab } from "@/content/labs";
import type { Heading } from "@/lib/content";
import { setLastLesson, toggleFocus, toggleMark, useProgress } from "@/lib/progress";
import type { Page } from "@/lib/voice-client";
import { LabCard, useLabOpen } from "./lesson-lab";
import { Mate } from "./mate";
import { Bar } from "./ui";

/** Percent of the article scrolled past, and the heading currently being read. */
function useReadingPosition(headings: Heading[]) {
  const [position, setPosition] = useState({ percent: 0, active: "" });

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const article = document.getElementById("article");
      if (!article) return;
      const { top, height } = article.getBoundingClientRect();
      const distance = height - window.innerHeight * 0.7;
      const percent = distance <= 0 ? 100 : Math.round(Math.min(1, Math.max(0, (80 - top) / distance)) * 100);
      const passed = headings.filter((h) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) < 140);
      const active = percent === 100 ? headings.at(-1)?.id : passed.at(-1)?.id;
      setPosition({ percent, active: active ?? "" });
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [headings]);

  return position;
}

function HeadingLinks({ headings, active }: { headings: Heading[]; active: string }) {
  return (
    <ul className="border-l border-line text-sm">
      {headings.map((h) => (
        <li key={h.id}>
          <a
            href={`#${h.id}`}
            aria-current={h.id === active ? "location" : undefined}
            className={`-ml-px block border-l-2 py-1.5 pl-4 leading-snug ${h.id === active ? "border-accent text-text" : "border-transparent text-muted hover:text-text"}`}
          >
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function OnThisPage({ headings, lab }: { headings: Heading[]; lab?: Lab }) {
  const { percent, active } = useReadingPosition(headings);
  const { focus } = useProgress();
  if (focus) return null;

  return (
    <aside className="sticky top-24 hidden max-h-[calc(100vh-11rem)] w-64 shrink-0 self-start overflow-y-auto xl:block">
      {lab && <LabCard lab={lab} id="open-lesson-lab" className="mb-7" />}
      <div className="flex justify-between text-sm">
        <span className="text-muted">Reading progress</span>
        <span className="tabular-nums">{percent}%</span>
      </div>
      <Bar value={percent} total={100} label="Reading progress" className="mt-2.5" />
      <nav aria-label="On this page" className="mt-7">
        <p className="mb-3 text-sm font-medium">On this page</p>
        <HeadingLinks headings={headings} active={active} />
      </nav>
    </aside>
  );
}

export function OnThisPageMobile({ headings }: { headings: Heading[] }) {
  const labOpen = useLabOpen();
  return (
    <details className={`mb-10 rounded-xl border border-line bg-surface ${labOpen ? "" : "xl:hidden"}`}>
      <summary className="flex list-none items-center gap-2.5 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <List size={16} aria-hidden /> On this page
      </summary>
      <nav aria-label="On this page" className="px-5 pb-4">
        <HeadingLinks headings={headings} active="" />
      </nav>
    </details>
  );
}

type BarProps = { id: string; page: Page; topicName: string; topicHref: string; index: number; total: number; prev?: LessonRef; next?: LessonRef };

export function ReaderBar({ id, page, topicName, topicHref, index, total, prev, next }: BarProps) {
  const { lessons, focus } = useProgress();
  const labOpen = useLabOpen();
  const done = Boolean(lessons[id]);

  useEffect(() => setLastLesson(id), [id]);

  const step = "flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm";
  const stepLink = (lesson: LessonRef | undefined, label: string, icon: React.ReactNode, before: boolean) => {
    const content = <>{before && icon}<span className="max-sm:sr-only">{label}</span>{!before && icon}</>;
    return lesson ? (
      <Link href={lesson.href} title={lesson.title} className={`${step} hover:bg-raised`}>{content}</Link>
    ) : (
      <span aria-disabled className={`${step} text-faint opacity-60`}>{content}</span>
    );
  };

  return (
    <div className={`fixed inset-x-0 bottom-0 z-10 flex h-14 items-center border-t border-line bg-bg px-3 sm:gap-3 sm:px-5 ${focus || labOpen ? "" : "lg:left-72"}`}>
      <div className="flex-1 max-lg:hidden">
        <button type="button" role="switch" aria-checked={focus} onClick={toggleFocus} className="flex items-center gap-3 rounded-md text-sm text-muted hover:text-text">
          <span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${focus ? "bg-accent" : "bg-raised"}`}>
            <span className={`size-4 rounded-full transition-transform ${focus ? "translate-x-4 bg-on-accent" : "bg-faint"}`} />
          </span>
          Focus mode
        </button>
      </div>
      <nav aria-label="Lessons" className="flex items-center gap-2 sm:gap-4">
        {stepLink(prev, "Prev", <ArrowLeft size={15} aria-hidden />, true)}
        <Link href={topicHref} className="whitespace-nowrap text-sm text-muted hover:text-text">
          <span className="max-sm:sr-only">{topicName}</span> <span className="tabular-nums text-faint sm:ml-1">{index + 1}/{total}</span>
        </Link>
        {stepLink(next, "Next", <ArrowRight size={15} aria-hidden />, false)}
      </nav>
      <div className="flex flex-1 justify-end gap-2">
        <Mate key={id} page={page} />
        <button
          type="button"
          aria-pressed={done}
          onClick={() => toggleMark("lessons", id)}
          className={`flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium ${done ? "bg-done-soft text-done" : "bg-accent text-on-accent hover:opacity-90"}`}
        >
          {done && <Check size={16} strokeWidth={2.5} aria-hidden />}
          {done ? "Completed" : "Mark complete"}
        </button>
      </div>
    </div>
  );
}
