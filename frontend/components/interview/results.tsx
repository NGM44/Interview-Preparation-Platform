"use client";

import { ArrowRight, Dumbbell } from "lucide-react";
import Link from "next/link";
import { useOpinions } from "@/lib/evals";
import { average, isWeak, type Interview } from "@/lib/interviews";
import { usePlan } from "@/lib/plan";
import { Upgrade } from "../plan";
import { Bar } from "../ui";
import { AnswerList, ScoreList } from "./answer-list";

export function Results({ interview }: { interview: Interview }) {
  const { answers } = interview;
  const { locked } = usePlan();
  const scoresOnly = locked("feedback");
  const { data: second } = useOpinions(interview.id);
  const marked = Object.values(second?.opinions ?? {});
  if (!answers.length) return <p className="mt-8 text-muted">You finished this interview without answering a question.</p>;
  const weak = answers.filter(isWeak).length;
  const topics = interview.topics.map((topic) => ({ topic, own: answers.filter((a) => a.topic === topic) })).filter(({ own }) => own.length);

  return (
    <div className="mt-8 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 lg:order-1">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Your answers</h2>
        {scoresOnly ? (
          <>
            <ScoreList answers={answers} />
            <Upgrade to="premium" title="See why you got these scores" className="mt-5">Read the feedback on each answer, what a full answer has, the common mistake, and a second opinion on your score. Then train on the weak ones.</Upgrade>
          </>
        ) : (
          <AnswerList answers={answers} opinions={second?.opinions} />
        )}
      </div>
      <aside aria-label="Your score" className="max-lg:order-first lg:order-2">
        <p className="text-4xl font-semibold tabular-nums">{average(answers)}<span className="text-lg font-normal text-faint"> / 10</span></p>
        <p className="mt-1 text-[15px] text-muted">Average of {answers.length} {answers.length === 1 ? "answer" : "answers"}{answers.length < interview.total && `, ${interview.total - answers.length} not asked`}</p>
        {scoresOnly ? null : second?.checking ? (
          <p role="status" className="mt-3 text-sm leading-relaxed text-muted">A second model is marking your answers too. This takes about a minute.</p>
        ) : marked.length > 0 && (
          <p className="mt-3 text-sm leading-relaxed text-muted">A second model marked your answers too. It agrees with {marked.filter((o) => o.opinion === "same").length} of {marked.length} scores.</p>
        )}
        <ul className="mt-6 space-y-4">
          {topics.map(({ topic, own }) => (
            <li key={topic}>
              <p className="flex justify-between gap-4 text-sm"><span>{topic}</span><span className="font-medium tabular-nums">{average(own)}</span></p>
              <Bar value={average(own)} total={10} label={topic} className="mt-1.5" />
            </li>
          ))}
        </ul>
        {weak > 0 && !scoresOnly && (
          <Link href={`/interview/train/${interview.id}`} className="mt-7 flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 font-medium text-on-accent hover:opacity-90">
            <Dumbbell size={17} aria-hidden /> Train on {weak} weak {weak === 1 ? "answer" : "answers"}
          </Link>
        )}
        {!scoresOnly && <Link href="/interview/weaknesses" className="mt-4 flex items-center gap-1.5 text-[15px] font-medium text-accent hover:underline">All your weaknesses <ArrowRight size={16} aria-hidden /></Link>}
      </aside>
    </div>
  );
}
