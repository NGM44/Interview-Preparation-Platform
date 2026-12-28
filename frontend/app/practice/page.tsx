import type { Metadata } from "next";
import Link from "next/link";
import { PracticeCount, PracticeLock } from "@/components/practice";
import { PASS_MARK } from "@/content/practice";
import { practiceSets, questionIds } from "@/lib/practice-plan";

export const metadata: Metadata = {
  title: "Practice with Mate",
  description: "Prepare for an interview out loud. Mate explains, asks, scores your answer and helps you improve it.",
};

export default function PracticePage() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Practice with Mate</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
        Prepare for an interview out loud. Mate explains the basics, asks a question, scores your answer, and helps you until it reaches {PASS_MARK} out of 10.
      </p>
      <ul className="mt-9 grid gap-4 sm:grid-cols-2">
        {practiceSets.map((set) => (
          <li key={set.slug} className="relative flex flex-col rounded-xl border border-line bg-surface p-5 hover:border-faint">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Link href={`/practice/${set.slug}`} className="after:absolute after:inset-0">{set.name}</Link> <PracticeLock slug={set.slug} /></h2>
            <p className="mb-5 mt-1.5 text-[15px] leading-relaxed text-muted">{set.summary}</p>
            <p className="mt-auto text-sm text-muted"><PracticeCount ids={questionIds(set.slug)} /> questions passed</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
