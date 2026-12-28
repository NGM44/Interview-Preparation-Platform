import { ArrowRight, ChevronRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LabView } from "@/components/labs";
import { LabCard, LessonLayout } from "@/components/lesson-lab";
import { OnThisPage, OnThisPageMobile, ReaderBar } from "@/components/reader";
import { LevelLabel } from "@/components/ui";
import { LessonVideo } from "@/components/video-player";
import { allLessons, getLesson, getTopic, lessonsOf } from "@/content/curriculum";
import { labOfLesson } from "@/content/labs";
import { videoOfLesson } from "@/content/videos";
import { getLessonSource } from "@/lib/content";

export const dynamicParams = false;
export const generateStaticParams = () => allLessons.map((l) => ({ topic: l.topic, lesson: l.slug }));

export async function generateMetadata({ params }: PageProps<"/[topic]/[lesson]">): Promise<Metadata> {
  const { topic, lesson } = await params;
  const found = getLesson(`${topic}/${lesson}`);
  return { title: found?.title, description: found?.summary };
}

export default async function LessonPage({ params }: PageProps<"/[topic]/[lesson]">) {
  const { topic: topicSlug, lesson: lessonSlug } = await params;
  const topic = getTopic(topicSlug);
  const lesson = getLesson(`${topicSlug}/${lessonSlug}`);
  if (!topic || !lesson) notFound();

  const { default: Body } = await import(`@/content/${topic.slug}/${lesson.slug}.mdx`);
  const { source, headings, minutes } = getLessonSource(topic.slug, lesson.slug);
  const lab = labOfLesson(lesson.id);
  const video = videoOfLesson(lesson.id);
  const lessons = lessonsOf(topic);
  const prev = lessons[lesson.index - 1];
  const next = lessons[lesson.index + 1];
  // Everything on the page, for Mate to answer from.
  const text = [lesson.summary, source, lab && `The lab on this page is the ${lab.title}. ${lab.summary}`].filter(Boolean).join("\n\n");

  return (
    <>
      <LessonLayout
        key={lesson.id}
        lab={lab}
        view={lab && <LabView slug={lab.slug} />}
        aside={<OnThisPage headings={headings} lab={lab} />}
      >
        <article id="article">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted">
            <Link href={`/${topic.slug}`} className="hover:text-text">{topic.name}</Link>
            <ChevronRight size={14} aria-hidden className="text-faint" />
            <span>{topic.modules.find((m) => m.lessons.some((l) => l.slug === lesson.slug))?.title}</span>
          </nav>
          <h1 className="mt-4 text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{lesson.title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">{lesson.summary}</p>
          <p className="mb-9 mt-5 flex items-center gap-5 border-b border-line pb-6 text-sm text-muted">
            <LevelLabel level={lesson.level} />
            <span className="flex items-center gap-1.5"><Clock size={15} aria-hidden /> {minutes} min read</span>
          </p>

          {video && <LessonVideo video={video} />}
          {lab && <LabCard lab={lab} className="mb-4 xl:hidden" />}
          <OnThisPageMobile headings={headings} />
          <div className="prose"><Body /></div>

          <Link
            href={next?.href ?? "/curated-30"}
            className="group mt-10 flex items-center gap-4 rounded-xl border border-line px-5 py-4 hover:bg-surface"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-muted">{next ? "Next lesson" : `That was the last ${topic.name} lesson. Now test yourself`}</span>
              <span className="mt-0.5 block font-medium">{next?.title ?? "Curated 30"}</span>
            </span>
            <ArrowRight size={19} aria-hidden className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />
          </Link>
        </article>
      </LessonLayout>
      <ReaderBar id={lesson.id} page={{ title: lesson.title, text }} topicName={topic.name} topicHref={`/${topic.slug}`} index={lesson.index} total={lessons.length} prev={prev} next={next} />
    </>
  );
}
