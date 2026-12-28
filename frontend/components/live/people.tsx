"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

const button = "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium disabled:cursor-default disabled:opacity-60";
export const primary = `${button} bg-accent text-on-accent enabled:hover:opacity-90`;
export const secondary = `${button} border border-line bg-bg enabled:hover:bg-raised`;

const arrow = "grid size-9 place-items-center rounded-lg border border-line text-muted enabled:hover:bg-raised enabled:hover:text-text disabled:cursor-default disabled:opacity-40";

const initials = (name: string) => name.split(" ").map((word) => word[0]).join("");

/** Somebody to book an interview with. What is below their details, such as the button, goes to the bottom. */
export function PersonCard({ name, about, facts, children }: { name: string; about: string; facts: [label: string, value: string][]; children: React.ReactNode }) {
  return (
    <li className="flex w-60 shrink-0 snap-start flex-col rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent">{initials(name)}</span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold leading-snug">{name}</h3>
          <p className="text-xs leading-snug text-muted">{about}</p>
        </div>
      </div>
      <dl className="mb-4 mt-3 space-y-1.5 text-sm leading-snug">
        {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-muted">{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="mt-auto flex flex-col gap-2">{children}</div>
    </li>
  );
}

type RowProps = {
  id: string;
  title: string;
  /** The first row on the page has the page's heading. */
  level: "h1" | "h2";
  /** Who is in it, such as "experts". */
  who: string;
  /** Whether they are made up. */
  sample: boolean;
  children: React.ReactNode;
};

/** A row of cards that scrolls sideways. */
export function PeopleRow({ id, title, level: Heading, who, sample, children }: RowProps) {
  const row = useRef<HTMLUListElement>(null);
  const [end, setEnd] = useState<"left" | "right" | null>("left");
  const scroll = (by: 1 | -1) => row.current?.scrollBy({ left: by * row.current.clientWidth * 0.8 });
  return (
    <section aria-labelledby={id}>
      <div className="flex items-center gap-2">
        <Heading id={id} className="min-w-0 flex-1 text-xl font-semibold tracking-tight">{title}</Heading>
        <button type="button" aria-label={`Earlier ${who}`} disabled={end === "left"} onClick={() => scroll(-1)} className={arrow}><ChevronLeft size={18} /></button>
        <button type="button" aria-label={`More ${who}`} disabled={end === "right"} onClick={() => scroll(1)} className={arrow}><ChevronRight size={18} /></button>
      </div>
      {sample && <p className="mt-1 text-sm text-warn">Sample data: these {who} are made up.</p>}
      <ul
        ref={row}
        onScroll={({ currentTarget: { scrollLeft, clientWidth, scrollWidth } }) => setEnd(scrollLeft < 2 ? "left" : scrollLeft + clientWidth > scrollWidth - 2 ? "right" : null)}
        className="mt-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain pb-3 motion-safe:scroll-smooth"
      >
        {children}
      </ul>
    </section>
  );
}
