"use client";

import { ArrowDown, ChevronDown, ChevronRight, Search, Star, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { questionsOf, type ListQuestion, type QuestionList } from "@/content/curated-lists";
import { getLesson, type Level } from "@/content/curriculum";
import { toggleMark, useProgress } from "@/lib/progress";
import { TopicIcon } from "./topic-icon";
import { Bar, DoneButton, LevelLabel } from "./ui";

const levels: Level[] = ["Basic", "Core", "Advanced"];

export function CuratedProgress({ list }: { list: QuestionList }) {
  const { questions: marks } = useProgress();
  const questions = questionsOf(list);
  const count = (some: ListQuestion[]) => some.filter((q) => marks[q.id]).length;
  return (
    <section aria-label="Your progress" className="self-start rounded-xl border border-line bg-surface p-5">
      <p className="text-3xl font-semibold tabular-nums">
        {count(questions)}
        <span className="text-lg font-normal text-faint"> / {questions.length}</span>
      </p>
      <Bar value={count(questions)} total={questions.length} label="Questions done" className="mt-4" />
      <dl className="mt-4 flex justify-between text-sm">
        {levels.map((level) => {
          const group = questions.filter((q) => q.level === level);
          return (
            <div key={level}>
              <dt className="text-muted">{level}</dt>
              <dd className="mt-0.5 tabular-nums">{count(group)} / {group.length}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

function QuestionRow({ q, n, open, onOpen }: { q: ListQuestion; n: number; open: boolean; onOpen: () => void }) {
  const progress = useProgress();
  const starred = Boolean(progress.starred[q.id]);
  const lesson = q.lesson ? getLesson(q.lesson) : undefined;

  return (
    <li id={q.id} className="border-t border-line">
      <div className="relative flex items-start gap-4 px-4 py-4 hover:bg-raised/50 sm:gap-5 sm:px-5">
        <DoneButton n={n} done={Boolean(progress.questions[q.id])} title={q.question} onToggle={() => toggleMark("questions", q.id)} />
        <div className="min-w-0 flex-1">
          <h3 className="font-medium leading-snug">
            <button type="button" aria-expanded={open} aria-controls={`${q.id}-answer`} onClick={onOpen} className="text-left after:absolute after:inset-0">
              {q.question}
            </button>
          </h3>
          <p className="mt-1 text-[15px] text-muted">{q.tests}</p>
          <p className="mt-2 text-[13px]"><LevelLabel level={q.level} /></p>
        </div>
        <button
          type="button"
          aria-pressed={starred}
          aria-label={`Star "${q.question}" for revision`}
          onClick={() => toggleMark("starred", q.id)}
          className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-lg hover:bg-raised ${starred ? "text-warn" : "text-faint hover:text-text"}`}
        >
          <Star size={17} fill={starred ? "currentColor" : "none"} />
        </button>
        <ChevronDown size={18} aria-hidden className={`mt-1.5 shrink-0 text-faint transition-transform max-sm:hidden ${open ? "rotate-180" : ""}`} />
      </div>
      {open && (
        <div id={`${q.id}-answer`} className="px-4 pb-6 sm:pl-[4.5rem] sm:pr-16">
          <p className="text-sm font-medium">A strong answer covers</p>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-muted marker:text-faint">
            {q.answer.map((point) => <li key={point}>{point}</li>)}
          </ul>
          <p className="mt-4 flex gap-2.5 rounded-lg bg-warn-soft px-3.5 py-3 text-[15px] leading-relaxed">
            <TriangleAlert size={17} className="mt-1 shrink-0 text-warn" aria-hidden />
            <span><strong className="font-medium">Avoid:</strong> {q.trap}</span>
          </p>
          {lesson && (
            <Link href={lesson.href} className="mt-4 inline-flex items-center gap-1 text-[15px] font-medium text-accent hover:underline">
              Read the lesson: {lesson.title} <ChevronRight size={16} aria-hidden />
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

export function CuratedList({ list }: { list: QuestionList }) {
  const progress = useProgress();
  const questions = questionsOf(list);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level | null>(null);
  const [starredOnly, setStarredOnly] = useState(false);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [openId, setOpenId] = useState<string | null>(null);

  const reveal = useCallback((id: string) => {
    const group = list.groups.find((g) => g.questions.some((q) => q.id === id));
    if (!group) return;
    setQuery("");
    setLevel(null);
    setStarredOnly(false);
    setClosed((c) => ({ ...c, [group.title]: false }));
    setOpenId(id);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, [list]);

  // Search results and shared links end in #question-id.
  useEffect(() => {
    const fromHash = () => reveal(window.location.hash.slice(1));
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [reveal]);

  const needle = query.trim().toLowerCase();
  const visible = questions.filter(
    (q) =>
      (!level || q.level === level) &&
      (!starredOnly || progress.starred[q.id]) &&
      (!needle || `${q.question} ${q.tests}`.toLowerCase().includes(needle)),
  );
  const filtering = Boolean(needle || level || starredOnly);
  const upNext = questions.find((q) => !progress.questions[q.id]);
  const chip = (on: boolean) => `flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm ${on ? "border-accent bg-accent-soft text-text" : "border-line text-muted hover:text-text"}`;

  return (
    <>
      {upNext && (
        <button type="button" onClick={() => reveal(upNext.id)} className="mt-8 flex max-w-full items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 text-left text-[15px] hover:bg-raised">
          <span className="truncate"><span className="text-muted">Up next:</span> {upNext.question}</span>
          <ArrowDown size={16} className="shrink-0" aria-hidden />
        </button>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-56 flex-1 items-center gap-2.5 rounded-lg border border-line px-3 focus-within:border-accent">
          <Search size={16} className="shrink-0 text-faint" aria-hidden />
          <span className="sr-only">Search this list</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search this list" className="w-full bg-transparent text-[15px] outline-none placeholder:text-faint" />
        </label>
        {levels.map((l) => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(level === l ? null : l)} className={chip(level === l)}>{l}</button>
        ))}
        <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly(!starredOnly)} className={chip(starredOnly)}>
          <Star size={14} aria-hidden /> Starred
        </button>
      </div>

      <div className="mt-5 space-y-3">
        {list.groups.map(({ title, topic, questions: all }) => {
          const rows = visible.filter((q) => all.includes(q));
          if (rows.length === 0) return null;
          const done = all.filter((q) => progress.questions[q.id]).length;
          const open = filtering || !closed[title];
          return (
            <section key={title} className="overflow-hidden rounded-xl border border-line bg-surface">
              <h2>
                <button type="button" aria-expanded={open} disabled={filtering} onClick={() => setClosed({ ...closed, [title]: open })} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5">
                  {topic && <TopicIcon topic={topic} size={19} />}
                  <span className="text-[17px] font-semibold">{title}</span>
                  <Bar value={done} total={all.length} label={`${title} questions done`} className="ml-auto w-44 max-sm:hidden" />
                  <span className="text-right text-[13px] tabular-nums text-muted max-sm:ml-auto sm:w-12">{done} / {all.length}</span>
                  <ChevronRight size={18} aria-hidden className={`text-faint transition-transform ${open ? "rotate-90" : ""}`} />
                </button>
              </h2>
              {open && (
                <ol>
                  {rows.map((q) => <QuestionRow key={q.id} q={q} n={questions.indexOf(q) + 1} open={openId === q.id} onOpen={() => setOpenId(openId === q.id ? null : q.id)} />)}
                </ol>
              )}
            </section>
          );
        })}
        {visible.length === 0 && (
          <p className="rounded-xl border border-line bg-surface px-5 py-10 text-center text-muted">
            {starredOnly && !needle && !level ? "Nothing starred yet. Use the star on any question to save it for revision." : "No questions match these filters. Clear one to see more."}
          </p>
        )}
      </div>
    </>
  );
}
