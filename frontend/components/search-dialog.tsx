"use client";

import { FileText, FlaskConical, MessageCircleQuestionMark, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { curatedLists, listHref } from "@/content/curated-lists";
import { allLessons, getTopic } from "@/content/curriculum";
import { labHref, labs } from "@/content/labs";

const icons = { lesson: FileText, lab: FlaskConical, question: MessageCircleQuestionMark };

const index = [
  ...allLessons.map((l) => ({ kind: "lesson" as const, href: l.href, title: l.title, detail: `${getTopic(l.topic)?.name} lesson`, text: `${l.title} ${l.short} ${l.summary} ${l.topic}`.toLowerCase() })),
  ...labs.map((l) => ({ kind: "lab" as const, href: labHref(l), title: l.title, detail: `${getTopic(l.topic)?.name} interactive lab`, text: `${l.title} ${l.summary} ${l.lesson} interactive`.toLowerCase() })),
  ...curatedLists.flatMap((list) =>
    list.groups.flatMap((group) =>
      group.questions.map((q) => ({ kind: "question" as const, href: `${listHref(list)}#${q.id}`, title: q.question, detail: `${list.name}, ${group.title}`, text: `${q.question} ${q.tests} ${q.lesson ?? ""} ${list.name} ${group.title}`.toLowerCase() })),
    ),
  ),
];

function Results({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (terms.length ? index.filter((item) => terms.every((t) => item.text.includes(t))) : index).slice(0, 8);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") setCursor(Math.min(cursor + 1, matches.length - 1));
    else if (e.key === "ArrowUp") setCursor(Math.max(cursor - 1, 0));
    else if (e.key === "Enter" && matches[cursor]) go(matches[cursor].href);
    else return;
    e.preventDefault();
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="shrink-0 text-faint" aria-hidden />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls="search-results"
          aria-activedescendant={matches.length ? `result-${cursor}` : undefined}
          aria-label="Search lessons and questions"
          placeholder="Search lessons and questions"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={onKeyDown}
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-faint"
        />
      </div>
      <ul id="search-results" role="listbox" aria-label="Results" className="max-h-[26rem] overflow-y-auto p-2">
        {matches.map((item, i) => {
          const Icon = icons[item.kind];
          return (
          <li
            key={item.href}
            id={`result-${i}`}
            role="option"
            aria-selected={i === cursor}
            onMouseMove={() => setCursor(i)}
            onClick={() => go(item.href)}
            className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 ${i === cursor ? "bg-raised" : ""}`}
          >
            <Icon size={17} className="shrink-0 text-faint" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate text-[15px]">{item.title}</span>
              <span className="block text-[13px] text-faint">{item.detail}</span>
            </span>
          </li>
          );
        })}
      </ul>
      {matches.length === 0 && <p className="px-5 pb-6 pt-3 text-sm text-muted">Nothing matches “{query}”. Try a single word such as “chunking” or “conflict”.</p>}
    </>
  );
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label="Search"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-[12vh] w-[min(38rem,calc(100vw-2rem))] rounded-xl border border-line bg-bg p-0 text-text shadow-2xl"
    >
      {open && <Results onClose={onClose} />}
    </dialog>
  );
}
