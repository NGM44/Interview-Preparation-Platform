import type { Metadata } from "next";
import { Breadcrumb } from "@/components/breadcrumb";
import { Weaknesses } from "@/components/interview/weaknesses";
import { PlanGate } from "@/components/plan";

export const metadata: Metadata = { title: "Your weaknesses", description: "The interview questions to work on, and the ones you answered well." };

export default function WeaknessesPage() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Breadcrumb above={[{ href: "/interview", name: "Mock AI Interview" }]} here="Your weaknesses" />
      <h1 className="text-3xl font-semibold tracking-tight">Your weaknesses</h1>
      <PlanGate feature="weaknesses" title="Work on your weak answers" text="Mate collects the questions you missed in your interviews, and practises them with you until you reach 9 out of 10." className="mt-8 max-w-3xl">
        <Weaknesses />
      </PlanGate>
    </div>
  );
}
