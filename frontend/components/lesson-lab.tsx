"use client";

import { ArrowRight, FlaskConical, Maximize2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { flushSync } from "react-dom";
import { labHref, type Lab } from "@/content/labs";

/** Whether the current lesson has its lab open beside the text. The app shell owns it, because the sidebar makes room. */
export const LabPanelContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({ open: false, setOpen: () => {} });
export const useLabOpen = () => useContext(LabPanelContext).open;

function useToggleLab() {
  const { setOpen } = useContext(LabPanelContext);
  return (open: boolean) => {
    // The text rewraps when its column changes width, so hold on to the block being read.
    const blocks = [...document.querySelectorAll("#article h1, #article .prose > *")];
    const reading = blocks.find((block) => block.getBoundingClientRect().bottom > 80);
    const before = reading?.getBoundingClientRect().top ?? 0;
    flushSync(() => setOpen(open));
    if (reading) window.scrollBy({ top: reading.getBoundingClientRect().top - before, behavior: "instant" });
    document.getElementById(open ? "lesson-lab" : "open-lesson-lab")?.focus({ preventScroll: true });
  };
}

/** Opens a lesson's own lab beside the text. On small screens, or for another lesson's lab, it is a link to the lab page. */
export function LabOpener({ lab, id, className, whenOpen, children }: { lab: Lab; id?: string; className: string; whenOpen?: React.ReactNode; children: React.ReactNode }) {
  const toggle = useToggleLab();
  const beside = usePathname() === `/${lab.lesson}`;
  const open = useLabOpen() && beside;

  return (
    <>
      {open && whenOpen}
      <Link
        id={id}
        href={labHref(lab)}
        className={`${className} ${open ? "lg:hidden" : ""}`}
        onClick={(e) => {
          if (!beside || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !window.matchMedia("(min-width: 64rem)").matches) return;
          e.preventDefault();
          toggle(true);
        }}
      >
        {children}
      </Link>
    </>
  );
}

/** Showcase card for the column beside the text. */
export function LabCard({ lab, id, className = "" }: { lab: Lab; id?: string; className?: string }) {
  return (
    <LabOpener lab={lab} id={id} className={`group block rounded-xl border border-accent bg-accent-soft p-4 ${className}`}>
      <span className="flex items-center gap-2 text-sm font-medium text-accent"><FlaskConical size={17} aria-hidden /> Interactive Lab</span>
      <span className="mt-2 block font-semibold leading-snug">{lab.title}</span>
      <span className="mt-1 block text-sm leading-relaxed text-muted">{lab.summary}</span>
      <span className="mt-3.5 flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent">
        <span>Try it<span className="max-lg:hidden"> beside the text</span></span>
        <ArrowRight size={15} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </LabOpener>
  );
}

const iconButton = "grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text";

/** The article with its side column, or with its lab on the right once that is open. */
export function LessonLayout({ lab, view, aside, children }: { lab?: Lab; view?: React.ReactNode; aside: React.ReactNode; children: React.ReactNode }) {
  const toggle = useToggleLab();
  const open = useLabOpen() && Boolean(lab);
  // Labs load on first use, then stay in place when closed so nothing typed or set is lost.
  const [started, setStarted] = useState(false);
  if (open && !started) setStarted(true);

  return (
    <div className={open ? "flex" : "mx-auto flex max-w-6xl justify-center gap-16 px-5 pb-32 pt-10 sm:px-8"}>
      <div className={open ? "w-full min-w-0 px-5 pb-32 pt-10 sm:px-8 lg:w-2/5" : "w-full min-w-0 max-w-[42.5rem]"}>
        <div className={open ? "mx-auto max-w-[42.5rem]" : ""}>{children}</div>
      </div>
      {!open && aside}
      {lab && started && (
        <section
          id="lesson-lab"
          hidden={!open}
          tabIndex={-1}
          aria-label={lab.title}
          className="sticky top-14 flex h-[calc(100dvh-7rem)] min-w-0 flex-1 flex-col self-start border-l border-line outline-none transition duration-200 starting:translate-x-6 starting:opacity-0 motion-reduce:transition-none max-lg:hidden"
        >
          <div className="flex items-center gap-1 border-b border-line bg-surface py-2 pl-6 pr-3">
            <FlaskConical size={19} aria-hidden className="shrink-0 text-accent" />
            <h2 className="ml-2 min-w-0 flex-1 truncate font-semibold">{lab.title}</h2>
            <Link href={labHref(lab)} title="Open as a full page" aria-label={`Open the ${lab.title} as a full page`} className={iconButton}><Maximize2 size={17} /></Link>
            <button type="button" title="Close the lab" aria-label="Close the lab" onClick={() => toggle(false)} className={iconButton}><X size={19} /></button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-14 pt-5">
            <p className="mb-6 leading-relaxed text-muted">{lab.summary}</p>
            {view}
          </div>
        </section>
      )}
    </div>
  );
}
