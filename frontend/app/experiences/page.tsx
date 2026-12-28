import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Outcome } from "@/components/ui";
import { experiences } from "@/content/experiences";

export const metadata: Metadata = {
  title: "Interview Experience",
  description: "Interviews that candidates went through, round by round, with the questions they were asked. Clone one to take it yourself.",
};

export default function ExperiencesPage() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Interview Experience</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
        Read how an interview went and what was asked in each round. Then clone it, and Mate asks you the same questions out loud.
      </p>
      <p className="mt-2 text-warn">Sample data: these companies and candidates are made up.</p>
      <ul className="mt-9 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {experiences.map((e) => (
          <li key={e.slug} className="group relative flex items-center gap-4 p-4 hover:bg-raised/50 sm:gap-6 sm:px-6 sm:py-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="text-lg font-semibold leading-snug"><Link href={`/experiences/${e.slug}`} className="after:absolute after:inset-0">{e.role}</Link></h2>
                <Outcome value={e.outcome} />
              </div>
              <p className="mt-0.5 text-[15px]">{e.company}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{e.summary}</p>
              <p className="mt-2 text-sm text-muted">{e.rounds.length} rounds, {e.rounds.flatMap((r) => r.questions).length} questions. {e.date}</p>
            </div>
            <ArrowRight size={19} aria-hidden className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-text max-sm:hidden" />
          </li>
        ))}
      </ul>
    </div>
  );
}
