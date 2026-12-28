"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

export type QuizItem = { q: string; options: string[]; answer: number; why: string };

/** The answers to choose from. Once one is picked, they show which is right. */
export function QuizOptions({ item, picked, onPick }: { item: QuizItem; picked: number | null; onPick: (option: number, button: HTMLElement) => void }) {
  const answered = picked !== null;
  return (
    <div className="space-y-2">
      {item.options.map((option, i) => {
        const right = answered && i === item.answer;
        const wrong = picked === i && i !== item.answer;
        return (
          <button
            key={option}
            type="button"
            disabled={answered}
            onClick={(e) => onPick(i, e.currentTarget)}
            className={`flex w-full items-center gap-3 rounded-lg border px-4 py-2.5 text-left text-[15px] leading-snug disabled:cursor-default ${
              right ? "border-done bg-done-soft" : wrong ? "border-hard bg-hard-soft" : answered ? "border-line text-faint" : "border-line bg-bg hover:border-accent"
            }`}
          >
            <span className="flex-1">{option}</span>
            {right && <Check size={17} className="shrink-0 text-done" aria-label="Correct answer" />}
            {wrong && <X size={17} className="shrink-0 text-hard" aria-label="Your answer, incorrect" />}
          </button>
        );
      })}
    </div>
  );
}

function QuizQuestion({ item, n }: { item: QuizItem; n: number }) {
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <fieldset className="border-t border-line px-5 py-5">
      <legend className="sr-only">Question {n}</legend>
      <p className="mb-3.5 font-medium leading-snug">{n}. {item.q}</p>
      <QuizOptions item={item} picked={picked} onPick={setPicked} />
      <div aria-live="polite">
        {picked !== null && (
          <p className="mt-3.5 text-[15px] leading-relaxed text-muted">
            <strong className={`font-medium ${picked === item.answer ? "text-done" : "text-hard"}`}>{picked === item.answer ? "Correct." : "Not quite."}</strong> {item.why}{" "}
            <button type="button" onClick={() => setPicked(null)} className="font-medium text-accent hover:underline">Try again</button>
          </p>
        )}
      </div>
    </fieldset>
  );
}

export function Quiz({ items }: { items: QuizItem[] }) {
  return (
    <section aria-label="Quick check" className="mt-12 overflow-hidden rounded-xl border border-line bg-surface">
      <h2 className="px-5 py-4 text-[17px] font-semibold">Quick check</h2>
      {items.map((item, i) => <QuizQuestion key={item.q} item={item} n={i + 1} />)}
    </section>
  );
}
