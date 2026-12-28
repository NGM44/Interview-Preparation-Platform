"use client";

import Link from "next/link";
import { listHref, questionsOf, type QuestionList } from "@/content/curated-lists";
import { useProgress } from "@/lib/progress";
import { Bar } from "./ui";

export function CuratedCards({ lists, className = "" }: { lists: QuestionList[]; className?: string }) {
  const { questions: marks } = useProgress();
  return (
    <ul className={`grid gap-4 ${className}`}>
      {lists.map((list) => {
        const all = questionsOf(list);
        const done = all.filter((q) => marks[q.id]).length;
        return (
          <li key={list.slug} className="relative flex flex-col rounded-xl border border-line bg-surface p-5 transition-colors focus-within:border-accent hover:border-faint">
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-line bg-bg text-xl font-bold tracking-tight">{all.length}</span>
              <h3 className="text-lg font-semibold leading-snug"><Link href={listHref(list)} className="after:absolute after:inset-0">{list.name}</Link></h3>
            </div>
            <p className="mb-6 mt-3 text-[15px] leading-relaxed text-muted">{list.summary}</p>
            <p className="mb-2.5 mt-auto flex justify-between text-[13px] tabular-nums text-muted">
              <span>{all.length} questions</span>
              <span>{done} / {all.length}</span>
            </p>
            <Bar value={done} total={all.length} label={`${list.name} questions done`} />
          </li>
        );
      })}
    </ul>
  );
}
