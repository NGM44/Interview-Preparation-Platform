import type { Metadata } from "next";
import { NewQuestions } from "@/components/admin/new-questions";

export const metadata: Metadata = {
  title: "New questions",
  description: "Questions that mock interviews needed and we did not have yet.",
  robots: { index: false, follow: false },
};

export default function NewQuestionsPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-10 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">New questions</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">What mock interviews needed and we did not have yet. Each question is written once and judged by a stronger model. If it passes, later interviews use it again without a new search.</p>
      <NewQuestions />
    </div>
  );
}
