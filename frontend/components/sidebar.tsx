"use client";

import { BriefcaseBusiness, Check, ChevronRight, ClipboardCheck, FlaskConical, GraduationCap, House, LogOut, MessageCircleQuestionMark, NotebookPen, Star, UserRound, Users, Video } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { lessonsOf, topics } from "@/content/curriculum";
import { labHref, labsOf } from "@/content/labs";
import type { User } from "@/lib/live";
import { useProgress } from "@/lib/progress";
import { request, toSignIn, useServer } from "@/lib/server";
import { useHydrated } from "@/lib/store";
import { TopicIcon } from "./topic-icon";

const row = "flex items-center gap-3 rounded-lg px-3 py-2 text-[15px]";
const tone = (active: boolean) => (active ? "bg-raised font-medium text-text" : "text-muted hover:bg-surface hover:text-text");

/** The staff pages. Everyone can open them, but only experts can change something there. */
const admin = [
  { href: "/admin/student", name: "Students", icon: Users },
  { href: "/admin/evals", name: "Evals", icon: ClipboardCheck },
  { href: "/admin/questions", name: "New questions", icon: MessageCircleQuestionMark },
];

function SignOut() {
  const { data } = useServer<User>("/me");
  const signOut = async () => {
    await request("/logout", { method: "POST" }).catch(() => {});
    toSignIn();
  };
  return (
    <button type="button" onClick={signOut} className={`${row} w-full text-left ${tone(false)}`}>
      <LogOut size={17} aria-hidden className="shrink-0" />
      <span className="min-w-0">Sign out{data && <span className="block truncate text-xs text-faint">{data.email}</span>}</span>
    </button>
  );
}

export function Sidebar({ pathname }: { pathname: string }) {
  const progress = useProgress();
  const activeTopic = pathname.split("/")[1];
  // Topics the reader opened or closed by hand. Otherwise only the current one is open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const hydrated = useHydrated();
  const starred = topics.filter((t) => progress.topics[t.slug]);

  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Curriculum" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-10">
        <Link href="/" className={`${row} ${tone(["", "curated", "curated-30"].includes(activeTopic))}`} aria-current={pathname === "/" ? "page" : undefined}>
          <House size={17} aria-hidden /> Home
        </Link>
        <Link href="/interview" className={`${row} ${tone(activeTopic === "interview")}`} aria-current={pathname === "/interview" ? "page" : undefined}>
          <BriefcaseBusiness size={17} aria-hidden /> Mock AI Interview
        </Link>
        <Link href="/live" className={`${row} ${tone(pathname === "/live")}`} aria-current={pathname === "/live" ? "page" : undefined}>
          <Video size={17} aria-hidden /> Live Mock Interview
        </Link>
        <Link href="/experiences" className={`${row} ${tone(activeTopic === "experiences")}`} aria-current={pathname === "/experiences" ? "page" : undefined}>
          <NotebookPen size={17} aria-hidden /> Interview Experience
        </Link>
        <Link href="/curriculum" className={`${row} ${tone(activeTopic === "curriculum")}`} aria-current={pathname === "/curriculum" ? "page" : undefined}>
          <GraduationCap size={17} aria-hidden /> Curriculum
        </Link>
        <Link href="/profile" className={`${row} ${tone(["/profile", "/plans"].includes(pathname))}`} aria-current={pathname === "/profile" ? "page" : undefined}>
          <UserRound size={17} aria-hidden /> Profile
        </Link>

        <div className="mx-3 my-3 border-t border-line" />
        <h2 className="px-3 pb-1.5 pt-1 text-[13px] font-medium text-muted">Admin portal</h2>
        {admin.map(({ href, name, icon: Icon }) => (
          <Link key={href} href={href} className={`${row} ${tone(false)}`}>
            <Icon size={17} aria-hidden /> {name}
          </Link>
        ))}

        <div className="mx-3 my-3 border-t border-line" />
        <h2 className="px-3 pb-1.5 pt-1 text-[13px] font-medium text-muted">Starred topics</h2>

        {hydrated && starred.length === 0 && (
          <p className="flex gap-3 px-3 py-1 text-sm leading-relaxed text-muted">
            <Star size={17} aria-hidden className="mt-[3px] shrink-0 text-faint" />
            <span>Star a topic on <Link href="/" className="text-accent hover:underline">Home</Link> and it will show here.</span>
          </p>
        )}

        {starred.map((topic) => {
          const lessons = lessonsOf(topic);
          const done = lessons.filter((l) => progress.lessons[l.id]).length;
          const open = toggled[topic.slug] ?? activeTopic === topic.slug;
          const href = `/${topic.slug}`;
          return (
            <div key={topic.slug} className="mb-1">
              <div className={`flex items-center rounded-lg ${tone(pathname === href)}`}>
                <Link href={href} className="flex flex-1 items-center gap-3 rounded-lg py-2 pl-3 text-[15px]" aria-current={pathname === href ? "page" : undefined}>
                  <TopicIcon topic={topic.slug} size={17} /> {topic.name}
                  <span className="ml-auto text-xs font-normal tabular-nums text-faint">{done}/{lessons.length}</span>
                </Link>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={`${open ? "Hide" : "Show"} ${topic.name} lessons`}
                  onClick={() => setToggled({ ...toggled, [topic.slug]: !open })}
                  className="grid size-9 place-items-center rounded-lg"
                >
                  <ChevronRight size={16} className={`transition-transform ${open ? "rotate-90" : ""}`} />
                </button>
              </div>

              {open && (
                <div className="mb-3 mt-1">
                  {topic.modules.map((module) => (
                    <div key={module.title}>
                      <p className="pb-1 pl-[41px] pt-2.5 text-[13px] text-faint">{module.title}</p>
                      <ul>
                        {module.lessons.map((lesson) => {
                          const id = `${topic.slug}/${lesson.slug}`;
                          const active = pathname === `/${id}`;
                          const complete = progress.lessons[id];
                          return (
                            <li key={lesson.slug}>
                              <Link href={`/${id}`} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg py-1.5 pl-3 pr-3 text-sm ${tone(active)}`}>
                                <span className={`grid size-[17px] shrink-0 place-items-center rounded-full border ${complete ? "border-done bg-done text-bg" : active ? "border-accent" : "border-line"}`}>
                                  {complete && <Check size={11} strokeWidth={3.5} aria-hidden />}
                                </span>
                                {lesson.short}
                                {complete && <span className="sr-only">(completed)</span>}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                  <p className="pb-1 pl-[41px] pt-2.5 text-[13px] text-faint">Interactive Lab</p>
                  <ul>
                    {labsOf(topic.slug).map((lab) => {
                      const active = pathname === labHref(lab);
                      return (
                        <li key={lab.slug}>
                          <Link href={labHref(lab)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg py-1.5 pl-3 pr-3 text-sm ${tone(active)}`}>
                            <FlaskConical size={17} aria-hidden className="shrink-0 text-accent" /> {lab.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <SignOut />
      </div>
    </div>
  );
}
