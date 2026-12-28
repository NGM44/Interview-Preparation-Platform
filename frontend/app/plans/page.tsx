import type { Metadata } from "next";
import { PlansPage } from "@/components/plans-page";

export const metadata: Metadata = {
  title: "Plans",
  description: "What Freemium, Premium and Futurense AI include.",
};

export default function Plans() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Plans</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">Every lesson is free. Larger plans add more practice with Mate, and time with people from the industry.</p>
      <PlansPage />
    </div>
  );
}
