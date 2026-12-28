import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LabCards } from "@/components/lab-links";
import { PracticeLink } from "@/components/practice";
import { TopicIcon } from "@/components/topic-icon";
import { LessonRows, TopicProgressCard } from "@/components/topic-lessons";
import { TopicVideos } from "@/components/topic-videos";
import { getTopic, lessonsOf, topics } from "@/content/curriculum";
import { questions } from "@/content/curated-30";
import { labsOf } from "@/content/labs";
import { topicVideos } from "@/content/videos";
import { getLessonSource } from "@/lib/content";
import { questionIds } from "@/lib/practice-plan";

export const dynamicParams = false;
export const generateStaticParams = () => topics.map((t) => ({ topic: t.slug }));

export async function generateMetadata({ params }: PageProps<"/[topic]">): Promise<Metadata> {
  const topic = getTopic((await params).topic);
  return { title: topic?.title, description: topic?.description };
}

export default async function TopicPage({ params }: PageProps<"/[topic]">) {
  const topic = getTopic((await params).topic);
  if (!topic) notFound();

  const minutes = Object.fromEntries(lessonsOf(topic).map((l) => [l.id, getLessonSource(l.topic, l.slug).minutes]));
  const total = Object.values(minutes).reduce((a, b) => a + b, 0);
  const questionCount = questions.filter((q) => q.topic === topic.slug).length;

  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-line bg-surface"><TopicIcon topic={topic.slug} size={26} /></span>
        <h1 className="min-w-0 flex-1 basis-60 text-balance text-3xl font-semibold leading-tight tracking-tight">{topic.title}</h1>
        <PracticeLink slug={topic.slug} ids={questionIds(topic.slug)} />
      </div>

      {/* A new key for each topic, so a video does not keep playing on the next one. */}
      <TopicVideos key={topic.slug} videos={topicVideos[topic.slug]} />

      <div className="mt-9 grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <p className="text-lg leading-relaxed">{topic.tagline}</p>
          <p className="mt-3 leading-relaxed text-muted">{topic.description}</p>
          <h2 className="mt-7 font-medium">After this topic you can</h2>
          <ul className="mt-3 space-y-2.5 text-[15px] text-muted">
            {topic.outcomes.map((o) => (
              <li key={o} className="flex gap-3"><Check size={17} className="mt-0.5 shrink-0 text-done" aria-hidden /> {o}</li>
            ))}
          </ul>
        </div>
        <TopicProgressCard slug={topic.slug} minutes={total} />
      </div>

      <LessonRows slug={topic.slug} minutes={minutes} />

      <section id="interactive-lab" className="mt-12">
        <h2 className="text-xl font-semibold tracking-tight">Interactive Lab</h2>
        <p className="mt-1.5 text-[15px] text-muted">Try the ideas from the lessons. Everything runs in your browser.</p>
        <LabCards items={labsOf(topic.slug)} />
      </section>

      <p className="mt-10 text-muted">
        Finished reading? Try the {questionCount} {topic.name} questions in{" "}
        <Link href="/curated-30" className="font-medium text-accent hover:underline">Curated 30</Link>.
      </p>
    </div>
  );
}
