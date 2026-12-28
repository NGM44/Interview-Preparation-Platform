"use client";

import { Cloud, CodeXml, Database, GitBranch, GraduationCap, Network, Palette, Terminal, Webhook, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { courseLevels, courses, getCourse } from "@/content/courses";
import { setCourse, useProfile } from "@/lib/profile";
import { useHydrated } from "@/lib/store";

/** Which course the learner is enrolled in. It asks until they choose one, and they can't change it here afterwards. */
export function EnrolledBanner({ className = "" }: { className?: string }) {
  const hydrated = useHydrated();
  const course = getCourse(useProfile().course);

  return (
    <section aria-label="Your course" className={`flex min-h-28 flex-wrap items-center gap-x-5 gap-y-4 rounded-xl bg-[#1f2a74] p-5 text-white sm:px-6 ${className}`}>
      <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-white/15"><GraduationCap size={24} aria-hidden /></span>
      {/* The saved course is only known in the browser, so the first paint is the empty banner. */}
      {hydrated && (course ? (
        <>
          <div className="min-w-0 flex-1 basis-60">
            <p className="text-sm text-white/80">You are enrolled in</p>
            <p className="mt-0.5 text-balance text-xl font-semibold leading-snug">{course.name}</p>
            <p className="mt-1 text-[15px] text-white/80">{course.institute}. {course.duration}.</p>
          </div>
          <Link href="/curriculum#subjects" className="flex h-10 items-center justify-center rounded-lg bg-white px-4 text-[15px] font-medium text-[#1f2a74] hover:bg-white/90 focus-visible:outline-white max-sm:w-full">See subjects</Link>
        </>
      ) : (
        <form action={(form) => setCourse(String(form.get("course")))} className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-x-5 gap-y-3">
          <label htmlFor="enrolled-course" className="flex-1 basis-60 text-xl font-semibold leading-snug">Which course are you enrolled in?</label>
          <div className="flex min-w-0 flex-1 basis-80 flex-wrap items-center gap-2">
            <select id="enrolled-course" name="course" defaultValue="" required className="h-10 min-w-0 flex-1 basis-48 rounded-lg border border-line bg-bg px-3 text-[15px] text-text focus-visible:outline-white">
              <option value="">Choose your course</option>
              {courseLevels.map((level) => (
                <optgroup key={level} label={level}>
                  {courses.filter((c) => c.level === level).map((c) => <option key={c.slug} value={c.slug}>{c.name}, {c.institute}</option>)}
                </optgroup>
              ))}
            </select>
            <button type="submit" className="h-10 rounded-lg bg-white px-4 text-[15px] font-medium text-[#1f2a74] hover:bg-white/90 focus-visible:outline-white">Save</button>
          </div>
        </form>
      ))}
    </section>
  );
}

/** Icons for the B.Tech's Year 1. A subject without one shows only its name. */
const icons: Record<string, LucideIcon> = {
  Python: Terminal,
  Git: GitBranch,
  APIs: Webhook,
  "Data Structure": Network,
  SQL: Database,
  HTML: CodeXml,
  CSS: Palette,
  AWS: Cloud,
};

function SubjectGrid({ subjects }: { subjects: string[] }) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {subjects.map((subject) => {
        const Icon = icons[subject];
        return (
          <li key={subject} className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-surface px-3 py-4 sm:p-5">
            {Icon && <span className="grid size-11 place-items-center rounded-lg bg-accent-soft text-accent"><Icon size={21} aria-hidden /></span>}
            <span className="hyphens-auto text-[15px] font-medium leading-snug [overflow-wrap:anywhere] sm:text-base">{subject}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Year 1 of the learner's course, or of the B.Tech until they choose one. */
export function YearOneSubjects() {
  const course = getCourse(useProfile().course) ?? courses[0];
  // Two semesters make a year. A course with one plain list doesn't say what is in which year, so all of it is shown.
  const parts = course.parts.filter(({ title }) => !title || /^(Year 1|Semester [12])\b/.test(title));
  const [first] = parts;
  const semesters = parts.length > 1;

  return (
    <>
      <h2 id="subjects-title" className="text-xl font-semibold tracking-tight">{semesters ? "Year 1" : (first.title ?? "Subjects")}</h2>
      <p className="mt-1.5 text-[15px] text-muted">{course.name}. {course.institute}.</p>
      {parts.map((part) => (
        <div key={part.title ?? "all"} className={semesters ? "mt-6" : "mt-5"}>
          {semesters && <h3 className="font-medium text-muted">{part.title}</h3>}
          <SubjectGrid subjects={part.subjects} />
        </div>
      ))}
    </>
  );
}
