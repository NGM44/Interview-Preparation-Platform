"use client";

import Link from "next/link";
import { useState } from "react";
import { saveTraining, useWeaknessPlan } from "@/lib/interviews";
import { PracticeSession } from "../practice";

/** Practice with Mate, on the weak answers of one interview or of all of them. */
export function Training({ set }: { set: string }) {
  const { data: plan, error, loading } = useWeaknessPlan(set);
  const [problem, setProblem] = useState("");

  if (error) return <p role="alert" className="mt-8 text-hard">{error}</p>;
  if (loading) return <p className="mt-8 text-muted">Loading…</p>;
  if (!plan) return <p className="mt-8 text-muted">There is nothing left to train here. <Link href="/interview/weaknesses" className="text-accent hover:underline">See all your answers</Link></p>;
  return (
    <>
      {problem && <p role="alert" className="mt-6 text-hard">This score was not saved. {problem}</p>}
      <PracticeSession plan={plan} onScore={(question, score) => void saveTraining(question, score).catch((cause: Error) => setProblem(cause.message))} />
    </>
  );
}
