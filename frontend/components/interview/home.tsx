"use client";

import { ArrowRight, Dumbbell } from "lucide-react";
import Link from "next/link";
import { average, dateOf, isWeak, titleOf, useCandidate } from "@/lib/interviews";
import { PlanLock } from "../plan";
import { NewInterviewForm } from "./new-interview";

/** The two ways to go: a new interview from a job description, or the weak answers so far. */
export function InterviewHome() {
  const { data: candidate, error, loading } = useCandidate();
  const interviews = candidate?.interviews ?? [];
  const weak = interviews.flatMap((i) => i.answers).filter(isWeak).length;

  return (
    <div className="mt-9 grid items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <NewInterviewForm experience={candidate?.experience} />

      <div className="min-w-0">
        <Link href="/interview/weaknesses" className="group block rounded-xl border border-accent bg-accent-soft p-5">
          <span className="flex items-center gap-2.5 font-semibold">
            <Dumbbell size={19} aria-hidden className="text-accent" /> Train on your weaknesses <PlanLock feature="weaknesses" />
            <ArrowRight size={18} aria-hidden className="ml-auto text-accent transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="mt-2 block text-[15px] leading-relaxed text-muted">
            {weak ? `${weak} ${weak === 1 ? "question" : "questions"} to work on.` : "Questions you miss in an interview are collected here."}
          </span>
        </Link>

        <h2 className="mt-9 text-lg font-semibold">Your interviews</h2>
        {error ? (
          <p role="alert" className="mt-2 text-[15px] text-hard">{error}</p>
        ) : loading ? (
          <p className="mt-2 text-[15px] text-muted">Loading…</p>
        ) : !interviews.length ? (
          <p className="mt-2 text-[15px] text-muted">None yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {interviews.map((i) => (
              <li key={i.id}>
                <Link href={`/interview/${i.id}`} className="flex items-start gap-4 py-3 hover:text-accent">
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-medium leading-snug">{titleOf(i)}</span>
                    <span className="mt-0.5 block text-sm text-muted">{dateOf(i)}{!i.finished && `, ${i.answers.length} of ${i.total} answered`}</span>
                  </span>
                  <span className="shrink-0 text-sm font-medium tabular-nums">{i.finished ? (i.answers.length ? `${average(i.answers)} / 10` : "No answers") : i.answers.length ? "Continue" : "Start"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
