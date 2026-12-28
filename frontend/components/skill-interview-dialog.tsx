"use client";

import { LoaderCircle, Mic } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { questions } from "@/content/curated-30";
import type { Topic } from "@/content/curriculum";
import { startSkillInterview, type Candidate } from "@/lib/interviews";
import { setName, useProfile } from "@/lib/profile";
import { messageOf } from "@/lib/server";
import { Dialog, DialogHeader } from "./dialog";
import { EXPERIENCE, field } from "./interview/new-interview";

type Props = { topic: Topic; candidate: Candidate | null; onClose: () => void };

function SkillInterviewForm({ topic, candidate, onClose }: Props) {
  const router = useRouter();
  const { name } = useProfile();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");
  const count = questions.filter((q) => q.topic === topic.slug).length;

  async function start(form: FormData) {
    // Asked only the first time. After that the server knows them.
    const details = candidate ?? { name: String(form.get("name")).trim(), experience: String(form.get("experience")) };
    setWorking(true);
    setProblem("");
    try {
      const id = await startSkillInterview(topic, details);
      setName(details.name);
      router.push(`/interview/${id}`);
    } catch (cause) {
      setProblem(messageOf(cause));
      setWorking(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void start(new FormData(e.currentTarget));
      }}
    >
      <DialogHeader title={`${topic.name} mock interview`} detail={topic.title} onClose={onClose} />
      <div className="space-y-5 px-5 py-5 sm:px-6">
        <p className="leading-relaxed">Mate asks you {count} questions on this skill out loud, and you see your scores at the end. It takes about {count * 2} minutes, and you can pause at any time.</p>
        {!candidate && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Your name
              <input name="name" defaultValue={name} required pattern=".*\S.*" title="Enter your name" maxLength={60} autoComplete="name" className={`${field} mt-1.5 font-normal`} />
            </label>
            <label className="text-sm font-medium">
              Your experience
              <select name="experience" defaultValue={EXPERIENCE[1]} className={`${field} mt-1.5 font-normal`}>
                {EXPERIENCE.map((e) => <option key={e}>{e}</option>)}
              </select>
            </label>
          </div>
        )}
        {problem && <p role="alert" className="text-[15px] text-hard">{problem}</p>}
      </div>
      <footer className="flex flex-wrap items-center justify-end gap-x-5 gap-y-3 border-t border-line px-5 py-4 sm:px-6">
        <p className="min-w-0 flex-1 basis-56 text-sm text-muted">Your answers are saved on this computer, and sent to OpenAI to score them.</p>
        <button type="submit" disabled={working} className="flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90 disabled:cursor-default disabled:opacity-60 max-sm:w-full">
          {working ? <LoaderCircle size={16} aria-hidden className="motion-safe:animate-spin" /> : <Mic size={16} aria-hidden />} Go to the interview
        </button>
      </footer>
    </form>
  );
}

export function SkillInterviewDialog({ topic, candidate, onClose }: Omit<Props, "topic"> & { topic: Topic | null }) {
  return (
    <Dialog label="Start your mock interview" onClose={onClose}>
      {topic && <SkillInterviewForm topic={topic} candidate={candidate} onClose={onClose} />}
    </Dialog>
  );
}
