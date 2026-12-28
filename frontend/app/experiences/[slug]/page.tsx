import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/breadcrumb";
import { CloneInterview } from "@/components/clone-interview";
import { PlanGate } from "@/components/plan";
import { Outcome } from "@/components/ui";
import { experiences, getExperience } from "@/content/experiences";
import { getClone } from "@/lib/experiences";

export const dynamicParams = false;
export const generateStaticParams = () => experiences.map((e) => ({ slug: e.slug }));

export async function generateMetadata({ params }: PageProps<"/experiences/[slug]">): Promise<Metadata> {
  const experience = getExperience((await params).slug);
  return { title: experience && `${experience.role} interview at ${experience.company}`, description: experience?.summary };
}

export default async function ExperiencePage({ params }: PageProps<"/experiences/[slug]">) {
  const { slug } = await params;
  const experience = getExperience(slug);
  const clone = getClone(slug);
  if (!experience || !clone) notFound();

  const { role, company, location, date, candidate, outcome, about, story, tips } = experience;
  // Numbered through the whole interview, as Mate asks them.
  const firstNumber = clone.rounds.map((_, i) => 1 + clone.rounds.slice(0, i).flatMap((r) => r.questions).length);

  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Breadcrumb above={[{ href: "/experiences", name: "Interview Experience" }]} here={company} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-balance text-3xl font-semibold tracking-tight">{role} at {company}</h1>
        <Outcome value={outcome} />
      </div>
      <p className="mt-3 text-[15px] text-muted">{candidate}. {location}. {date}</p>

      <div className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <aside className="lg:order-last">
          <div className="lg:sticky lg:top-20">
            <PlanGate feature="clone" title="Take this interview yourself" text="Mate asks you the same questions out loud, round by round, and scores your answers.">
              <CloneInterview clone={clone} />
            </PlanGate>
            <p className="mt-3 text-sm text-warn">Sample data: this company and candidate are made up.</p>
          </div>
        </aside>

        <div className="min-w-0">
          <section>
            <h2 className="text-xl font-semibold tracking-tight">How it went</h2>
            <p className="mt-3 leading-relaxed">{story}</p>
            <p className="mt-3 leading-relaxed text-muted">{about}</p>
          </section>

          {clone.rounds.map((round, i) => (
            <section key={round.title} className="mt-10">
              <h2 className="text-xl font-semibold tracking-tight">{round.title}</h2>
              <p className="mt-1 text-[15px] text-muted">{round.format}</p>
              <p className="mt-3 leading-relaxed">{round.story}</p>
              <h3 className="mt-5 text-sm font-medium">Questions asked</h3>
              <ol className="mt-2 overflow-hidden rounded-xl border border-line bg-surface">
                {round.questions.map((q, n) => (
                  <li key={q.question} className="flex gap-4 border-line px-4 py-3.5 leading-snug not-first:border-t sm:px-5">
                    <span className="w-5 shrink-0 text-right tabular-nums text-faint" aria-hidden>{firstNumber[i] + n}</span>
                    {q.question}
                  </li>
                ))}
              </ol>
            </section>
          ))}

          <section className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">Advice from the candidate</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-faint">
              {tips.map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
