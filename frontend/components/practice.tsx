"use client";

import { ArrowRight, AudioLines, Check, Eye, Mic, Pause } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { freePracticeSet } from "@/content/plans";
import { PASS_MARK, vocabulary } from "@/content/practice";
import { clearScores, passed, readPractice, saveScore, setExplainFirst, useExplainFirst, useScores } from "@/lib/practice";
import type { PracticePlan } from "@/lib/practice-plan";
import { useVoiceCall } from "@/lib/use-voice-call";
import type { PracticeEvent } from "@/lib/voice-client";
import { KeyPoints } from "./key-points";
import { Toggle } from "./labs/kit";
import { PlanLock } from "./plan";
import { STATUS, Transcript } from "./transcript";
import { Bar } from "./ui";

const RULES = [
  "Answer out loud, or say “I don’t know” to hear the answer in key points.",
  `Mate scores your answer and tells you what is missing. You try again until it reaches ${PASS_MARK} out of 10.`,
  "Ask anything on the way. You can also say “repeat”, “slower” or “skip”.",
];

type Props = {
  plan: PracticePlan;
  /** Called with every score, also when the scores are kept somewhere else too. */
  onScore?: (question: string, score: number) => void;
};

export function PracticeSession({ plan, onScore }: Props) {
  const scores = useScores();
  const explainFirst = useExplainFirst();
  const [now, setNow] = useState<PracticeEvent | null>(null);
  const [peek, setPeek] = useState(false);
  const questions = plan.parts.flatMap((part) => part.questions);
  const done = questions.filter((q) => passed(scores[q.id])).length;

  const { status, messages, error, toggle, change } = useVoiceCall({
    opening: () => {
      const { best, explainFirst } = readPractice();
      return { kind: "practice", data: { vocabulary, ...plan, explainFirst, passMark: PASS_MARK, done: questions.filter((q) => passed(best[q.id])).map((q) => q.id) } };
    },
    onPractice: (event) => {
      if (event.question && event.score !== undefined) {
        saveScore(event.question, event.score);
        onScore?.(event.question, event.score);
      }
      setNow(event);
      setPeek(false);
    },
  });

  const on = status !== "idle";
  const finished = done === questions.length;
  const current = questions.find((q) => q.id === now?.question);
  const asking = current && now?.stage === "asking";
  // On the learner's turn the key points are hidden, so that they answer from memory.
  const showPoints = now?.revealed && (status === "speaking" || peek);

  function changeExplaining(explainFirst: boolean) {
    setExplainFirst(explainFirst);
    change({ explainFirst }, `Explain first: ${explainFirst ? "on" : "off"}`);
  }

  function startAgain() {
    if (!window.confirm("Clear your scores for these questions and start again?")) return;
    clearScores(questions.map((q) => q.id));
    setNow(null);
  }

  return (
    <div className="mt-9 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0">
        <section aria-label="Practice" className="overflow-hidden rounded-xl border border-line">
          <div className="flex items-center gap-2.5 border-b border-line bg-surface py-2.5 pl-5 pr-2.5 text-sm">
            <span className={`size-2 rounded-full ${STATUS[status].dot}`} aria-hidden />
            <span className="font-medium">Mate</span>
            <span role="status" className="flex-1 text-muted">{STATUS[status].label}</span>
            {(on || !finished) && (
              <button type="button" onClick={toggle} className={`flex h-10 items-center gap-2 rounded-lg px-4 text-[15px] font-medium ${on ? "border border-line bg-bg hover:bg-raised" : "bg-accent text-on-accent hover:opacity-90"}`}>
                {on ? <Pause size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
                {on ? "Pause" : done || now ? "Continue" : "Start practice"}
              </button>
            )}
          </div>

          {!finished && (
            <fieldset disabled={status === "connecting"} className="border-b border-line px-5 py-2.5 sm:px-6">
              <Toggle
                label="Explain first"
                hint={explainFirst ? "Mate explains the basics of each part, then asks." : "Mate goes straight to the questions."}
                checked={explainFirst}
                onChange={changeExplaining}
              />
            </fieldset>
          )}

          <div className="px-5 py-6 sm:px-6">
            {asking ? (
              <>
                <p className="text-sm text-muted">{now.part}</p>
                <h2 className="mt-1.5 text-balance text-2xl font-semibold leading-snug tracking-tight">{current.question}</h2>
                {now.score !== undefined && (
                  <p className="mt-4 text-[15px]">
                    <span className={`text-xl font-semibold tabular-nums ${now.passed ? "text-done" : "text-warn"}`}>{now.score}</span>
                    <span className="text-muted"> / 10. {now.passed ? "On to the next one." : `Try again to reach ${PASS_MARK}.`}</span>
                  </p>
                )}
                {showPoints && (
                  <KeyPoints points={current.points} marks={now.marks} className="mt-5 border-t border-line pt-5" />
                )}
                {now.revealed && !showPoints && (
                  <button type="button" onClick={() => setPeek(true)} className="mt-5 flex items-center gap-2 text-[15px] font-medium text-accent hover:underline">
                    <Eye size={17} aria-hidden /> Show the key points
                  </button>
                )}
              </>
            ) : on && now?.stage === "explaining" ? (
              <>
                <p className="text-sm text-muted">First, the basics</p>
                <h2 className="mt-1.5 text-balance text-2xl font-semibold leading-snug tracking-tight">{now.part}</h2>
              </>
            ) : finished ? (
              <>
                <h2 className="text-2xl font-semibold tracking-tight">All {questions.length} answers are at {PASS_MARK} or above</h2>
                <p className="mt-2 leading-relaxed text-muted">Start again before your interview to keep them fresh.</p>
              </>
            ) : (
              <ul className="space-y-3">
                {RULES.map((rule) => (
                  <li key={rule} className="flex gap-3 leading-relaxed"><Check size={18} aria-hidden className="mt-1 shrink-0 text-done" /> {rule}</li>
                ))}
              </ul>
            )}
          </div>

          {(error || messages.length > 0) && <Transcript messages={messages} error={error} className="max-h-80 border-t border-line px-5 py-4 sm:px-6" />}
          <p className="border-t border-line px-5 py-2.5 text-xs text-faint sm:px-6">AI-generated voice and scores. Your microphone is on until you press Pause. What you both say is saved on this computer and checked by a second model.</p>
        </section>
      </div>

      <aside aria-label="Your progress">
        <div className="flex items-baseline justify-between">
          <p className="text-3xl font-semibold tabular-nums">{done}<span className="text-lg font-normal text-faint"> / {questions.length}</span></p>
          <p className="text-sm text-muted">answers at {PASS_MARK} or above</p>
        </div>
        <Bar value={done} total={questions.length} label="Answers at the pass mark" className="mt-4" />
        {plan.parts.map((part) => (
          <section key={part.title} className="mt-6">
            <h3 className="text-sm font-medium">{part.title}</h3>
            <ul className="mt-2 space-y-2">
              {part.questions.map((q) => (
                <li key={q.id} aria-current={on && q.id === now?.question ? "step" : undefined} className="flex gap-3 text-sm leading-snug text-muted aria-[current]:font-medium aria-[current]:text-text">
                  <span className={`w-5 shrink-0 text-right font-medium tabular-nums ${passed(scores[q.id]) ? "text-done" : scores[q.id] === undefined ? "text-faint" : "text-warn"}`}>
                    <span className="sr-only">Best score: </span>{scores[q.id] ?? "–"}
                  </span>
                  {q.question}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!on && questions.some((q) => scores[q.id] !== undefined) && (
          <button type="button" onClick={startAgain} className="mt-7 text-sm font-medium text-muted underline underline-offset-4 hover:text-text">Clear scores and start again</button>
        )}
      </aside>
    </div>
  );
}

/** How far each set has got, as "3 / 10". */
export function PracticeCount({ ids }: { ids: string[] }) {
  const scores = useScores();
  return <span className="tabular-nums">{ids.filter((id) => passed(scores[id])).length} / {ids.length}</span>;
}

/** Shown on a practice set that the plan doesn't include. */
export const PracticeLock = ({ slug, className }: { slug: string; className?: string }) => (slug === freePracticeSet ? null : <PlanLock feature="allPractice" className={className} />);

/** The way into practice, at the top right of a topic page. As wide as the column below it. */
export function PracticeLink({ slug, ids }: { slug: string; ids: string[] }) {
  return (
    <Link href={`/practice/${slug}`} className="group flex h-14 items-center gap-2.5 rounded-xl border border-accent bg-accent-soft px-5 max-sm:w-full xl:w-80">
      <AudioLines size={19} aria-hidden className="shrink-0 text-accent" />
      <span className="font-semibold">Practice with Mate</span>
      <PracticeLock slug={slug} />
      <span className="ml-auto text-sm text-muted"><PracticeCount ids={ids} /><span className="sr-only"> questions passed</span></span>
      <ArrowRight size={18} aria-hidden className="shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
