import type { Metadata } from "next";
import { Evals } from "@/components/admin/evals";

export const metadata: Metadata = {
  title: "Evals",
  description: "How Mate did in every voice session, checked by a second model.",
  robots: { index: false, follow: false },
};

export default function EvalsPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-10 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Evals</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">How Mate did in every voice session. When one ends, a stronger model marks each answer again without seeing Mate’s score, and looks for faults in what Mate said.</p>
      <Evals />
    </div>
  );
}
