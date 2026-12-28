import type { Metadata } from "next";
import { EnrolledBanner, YearOneSubjects } from "@/components/courses";

export const metadata: Metadata = {
  title: "Curriculum",
  description: "The Year 1 subjects of your Futurense course.",
};

export default function CurriculumPage() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <h1 className="sr-only">Curriculum</h1>
      <EnrolledBanner />
      {/* Marks the part that the Futurense LMS will fill. Until it is embedded, the subjects come from content/courses.ts. */}
      <section id="subjects" aria-labelledby="subjects-title" className="relative mt-10 rounded-2xl border-2 border-dotted border-accent px-4 py-5 sm:px-6 sm:pb-6 sm:pt-8">
        <p className="mb-4 text-sm font-medium text-accent sm:absolute sm:left-5 sm:top-0 sm:mb-0 sm:-translate-y-1/2 sm:bg-bg sm:px-2">Iframe from the current course offered by the Futurense LMS</p>
        <YearOneSubjects />
      </section>
    </div>
  );
}
