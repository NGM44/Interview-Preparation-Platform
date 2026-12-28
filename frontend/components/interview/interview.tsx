"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { dateOf, deleteInterview, titleOf, useCandidate } from "@/lib/interviews";
import { Results } from "./results";
import { InterviewRoom } from "./room";

/** One interview: the room until it is finished, and its results afterwards. */
export function InterviewPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: candidate, error, loading, reload } = useCandidate();
  const [problem, setProblem] = useState("");
  const interview = candidate?.interviews.find((i) => i.id === id);

  if (error) return <p role="alert" className="text-hard">{error}</p>;
  if (loading) return <p className="text-muted">Loading…</p>;
  if (!interview) return <p className="text-muted">This interview isn’t here any more. <Link href="/interview" className="text-accent hover:underline">Start a new one</Link></p>;

  async function remove() {
    if (!window.confirm("Delete this interview, with its job description, answers and scores?")) return;
    try {
      await deleteInterview(id);
      router.push("/interview");
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : String(cause));
    }
  }

  return (
    <>
      <h1 className="text-balance text-3xl font-semibold tracking-tight">{titleOf(interview)}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{dateOf(interview)}. {interview.total} questions on {interview.topics.join(", ")}.</p>
      {interview.finished ? <Results interview={interview} /> : <InterviewRoom interview={interview} onFinish={reload} />}
      {problem && <p role="alert" className="mt-8 text-hard">{problem}</p>}
      <button type="button" onClick={remove} className="mt-12 text-sm font-medium text-muted underline underline-offset-4 hover:text-text">Delete this interview</button>
    </>
  );
}
