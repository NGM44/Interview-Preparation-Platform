import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlanGate } from "@/components/plan";
import { PracticeSession } from "@/components/practice";
import { freePracticeSet } from "@/content/plans";
import { getPlan, practiceSets } from "@/lib/practice-plan";

export const dynamicParams = false;
export const generateStaticParams = () => practiceSets.map((set) => ({ set: set.slug }));

const findSet = (slug: string) => practiceSets.find((set) => set.slug === slug);

export async function generateMetadata({ params }: PageProps<"/practice/[set]">): Promise<Metadata> {
  const set = findSet((await params).set);
  return { title: `Practice with Mate: ${set?.name}`, description: set?.summary };
}

export default async function PracticeSetPage({ params }: PageProps<"/practice/[set]">) {
  const { set: slug } = await params;
  const set = findSet(slug);
  const plan = getPlan(slug);
  if (!set || !plan) notFound();

  const session = <PracticeSession key={slug} plan={plan} />;
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
        <Link href="/practice" className="hover:text-text">Practice with Mate</Link>
        <ChevronRight size={14} aria-hidden className="text-faint" />
        <span>{set.name}</span>
      </nav>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">{set.name}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{set.summary}</p>
      {slug === freePracticeSet ? session : (
        <PlanGate feature="allPractice" title="Practise these questions out loud" text="Mate explains each part, asks you questions, scores your answers and helps you improve them. On Freemium, you can practise RAG." className="mt-9 max-w-3xl">
          {session}
        </PlanGate>
      )}
    </div>
  );
}
