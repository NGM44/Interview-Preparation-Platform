import { ContinueCard, CuratedPreview, MockInterviewCard, TopicCards } from "@/components/home";
import { LabCards } from "@/components/lab-links";
import { allLessons, lessonsOf, topics } from "@/content/curriculum";
import { labs } from "@/content/labs";
import { getLessonSource } from "@/lib/content";

export default function HomePage() {
  const minutes = Object.fromEntries(
    topics.map((t) => [t.slug, lessonsOf(t).reduce((sum, l) => sum + getLessonSource(l.topic, l.slug).minutes, 0)]),
  );

  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <h1 className="max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Read your way through RAG, Behaviour and Agents</h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
        {allLessons.length} short lessons in a fixed order, each with a quick check at the end. Your progress is saved in this browser.
      </p>
      <ContinueCard />
      <MockInterviewCard />
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Topics</h2>
      <p className="mt-1.5 text-[15px] text-muted">Star a topic to show it in the left menu and in the skills on your profile.</p>
      <TopicCards minutes={minutes} />
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Curated questions</h2>
      <p className="mt-1.5 text-[15px] text-muted">Short lists to prepare before an interview, each question with what a strong answer covers.</p>
      <CuratedPreview />
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Interactive Lab</h2>
      <LabCards items={topics.map((t) => labs.find((l) => l.topic === t.slug)!)} />
    </div>
  );
}
