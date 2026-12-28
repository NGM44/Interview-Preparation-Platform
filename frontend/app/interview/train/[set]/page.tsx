import type { Metadata } from "next";
import { Breadcrumb } from "@/components/breadcrumb";
import { Training } from "@/components/interview/training";
import { PlanGate } from "@/components/plan";

export const metadata: Metadata = { title: "Train on your weaknesses", description: "Practise the questions you missed in a mock interview." };

/** `set` is the id of an interview, or "all". */
export default async function TrainPage({ params }: PageProps<"/interview/train/[set]">) {
  const { set } = await params;
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Breadcrumb above={[{ href: "/interview", name: "Mock AI Interview" }, { href: "/interview/weaknesses", name: "Your weaknesses" }]} here="Training" />
      <h1 className="text-3xl font-semibold tracking-tight">Train on your weaknesses</h1>
      <PlanGate feature="weaknesses" title="Work on your weak answers" text="Mate collects the questions you missed in your interviews, and practises them with you until you reach 9 out of 10." className="mt-8 max-w-3xl">
        <Training key={set} set={set} />
      </PlanGate>
    </div>
  );
}
