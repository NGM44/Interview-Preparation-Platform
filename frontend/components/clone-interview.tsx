"use client";

import { LoaderCircle, Mic } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Clone } from "@/lib/experiences";
import { cloneInterview, useCandidate } from "@/lib/interviews";
import { setName, useProfile } from "@/lib/profile";
import { useHydrated } from "@/lib/store";
import { EXPERIENCE, field } from "./interview/new-interview";

/** Turns an experience into a mock interview with the same questions, and opens it. */
export function CloneInterview({ clone }: { clone: Clone }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { name } = useProfile();
  const { data: candidate, error, loading } = useCandidate();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");

  const total = clone.rounds.flatMap((r) => r.questions).length;
  const started = candidate?.interviews.find((i) => !i.finished && i.role === clone.role && i.company === clone.company);

  async function start(form: FormData) {
    // Asked only the first time. After that the server knows them.
    const details = candidate ?? { name: String(form.get("name")).trim(), experience: String(form.get("experience")) };
    setWorking(true);
    setProblem("");
    try {
      const id = await cloneInterview(clone, details);
      setName(details.name);
      router.push(`/interview/${id}`);
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : String(cause));
      setWorking(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void start(new FormData(e.currentTarget));
      }}
      className="rounded-xl border border-accent bg-accent-soft p-5"
    >
      <h2 className="font-semibold">Take this interview yourself</h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
        Mate asks you the same {total} questions out loud, round by round. You see your scores at the end.
      </p>
      {!loading && !candidate && (
        <div className="mt-4 space-y-3">
          <label className="block text-sm font-medium">
            Your name
            {/* The key fills in the saved name once it can be read. */}
            <input key={`${hydrated}`} name="name" defaultValue={name} required pattern=".*\S.*" maxLength={60} autoComplete="name" className={`${field} mt-1.5 font-normal`} />
          </label>
          <label className="block text-sm font-medium">
            Your experience
            <select name="experience" defaultValue={EXPERIENCE[1]} className={`${field} mt-1.5 font-normal`}>
              {EXPERIENCE.map((e) => <option key={e}>{e}</option>)}
            </select>
          </label>
        </div>
      )}
      <button type="submit" disabled={loading || working} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 font-medium text-on-accent hover:opacity-90 disabled:cursor-default disabled:opacity-60">
        {working ? <LoaderCircle size={17} aria-hidden className="motion-safe:animate-spin" /> : <Mic size={17} aria-hidden />} Clone the Interview
      </button>
      {started && (
        <Link href={`/interview/${started.id}`} className="mt-3 block text-center text-sm font-medium text-accent hover:underline">
          Continue the one you started, {started.answers.length} of {started.total} answered
        </Link>
      )}
      {(problem || error) && <p role="alert" className="mt-3 text-[15px] text-hard">{problem || error}</p>}
    </form>
  );
}
