"use client";

import { Dumbbell } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PASS_MARK } from "@/content/practice";
import { dateOf, isWeak, titleOf, useCandidate, WEAK_BELOW, type Answer } from "@/lib/interviews";
import { AnswerList } from "./answer-list";

const VIEWS = [
  { key: "weak", label: "To work on", shows: isWeak, empty: "Nothing to work on. Questions you miss in an interview will be collected here." },
  { key: "strong", label: "Answered well", shows: (a: Answer) => !isWeak(a), empty: "Nothing here yet." },
] as const;

/** Every answer so far, in one set for each interview: the weak ones, and the good ones. */
export function Weaknesses() {
  const { data: candidate, error, loading } = useCandidate();
  const [key, setKey] = useState<"weak" | "strong">("weak");
  const view = VIEWS.find((v) => v.key === key)!;

  if (error) return <p role="alert" className="mt-8 text-hard">{error}</p>;
  if (loading) return <p className="mt-8 text-muted">Loading…</p>;

  const interviews = candidate?.interviews ?? [];
  const sets = interviews.map((interview) => ({ interview, answers: interview.answers.filter(view.shows) })).filter((set) => set.answers.length);
  const train = "flex h-10 items-center gap-2 rounded-lg px-4 text-[15px] font-medium";

  return (
    <>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
        Answers below {WEAK_BELOW} out of 10 are kept here. One leaves the list when you reach {PASS_MARK} in training.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Which answers to show" className="flex rounded-lg border border-line p-0.5 text-[15px]">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" aria-pressed={v.key === key} onClick={() => setKey(v.key)} className={`rounded-md px-3.5 py-1.5 font-medium ${v.key === key ? "bg-raised" : "text-muted hover:text-text"}`}>
              {v.label} <span className="tabular-nums text-faint">{interviews.flatMap((i) => i.answers).filter(v.shows).length}</span>
            </button>
          ))}
        </div>
        {key === "weak" && sets.length > 1 && <Link href="/interview/train/all" className={`${train} bg-accent text-on-accent hover:opacity-90`}><Dumbbell size={17} aria-hidden /> Train on all of them</Link>}
      </div>

      {!sets.length && <p className="mt-8 text-muted">{view.empty}</p>}
      {sets.map(({ interview, answers }) => (
        <section key={interview.id} className="mt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight"><Link href={`/interview/${interview.id}`} className="hover:text-accent">{titleOf(interview)}</Link></h2>
              <p className="mt-1 text-sm text-muted">{dateOf(interview)}</p>
            </div>
            {key === "weak" && <Link href={`/interview/train/${interview.id}`} className={`${train} border border-line hover:bg-raised`}><Dumbbell size={17} aria-hidden /> Train on these</Link>}
          </div>
          <AnswerList answers={answers} />
        </section>
      ))}
    </>
  );
}
