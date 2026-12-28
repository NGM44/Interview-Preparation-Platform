import { BookOpen, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LabView } from "@/components/labs";
import { getTopic } from "@/content/curriculum";
import { getLab, labs, lessonOfLab } from "@/content/labs";

export const dynamicParams = false;
export const generateStaticParams = () => labs.map((l) => ({ topic: l.topic, lab: l.slug }));

export async function generateMetadata({ params }: PageProps<"/[topic]/lab/[lab]">): Promise<Metadata> {
  const lab = getLab((await params).lab);
  return { title: lab?.title, description: lab?.summary };
}

export default async function LabPage({ params }: PageProps<"/[topic]/lab/[lab]">) {
  const { topic: topicSlug, lab: labSlug } = await params;
  const lab = getLab(labSlug);
  const topic = getTopic(topicSlug);
  if (!lab || !topic || lab.topic !== topic.slug) notFound();

  const lesson = lessonOfLab(lab);

  return (
    <div className="mx-auto max-w-[80rem] px-5 pb-24 pt-10 sm:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
        <Link href={`/${topic.slug}`} className="hover:text-text">{topic.name}</Link>
        <ChevronRight size={14} aria-hidden className="text-faint" />
        <Link href={`/${topic.slug}#interactive-lab`} className="hover:text-text">Interactive Lab</Link>
      </nav>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{lab.title}</h1>
      <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted">{lab.summary}</p>
      <Link href={lesson.href} className="mt-4 inline-flex items-center gap-2 text-[15px] font-medium text-accent hover:underline">
        <BookOpen size={17} aria-hidden /> Read the lesson: {lesson.title}
      </Link>
      <div className="mt-9"><LabView slug={lab.slug} /></div>
    </div>
  );
}
