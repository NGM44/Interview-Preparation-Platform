import type { Metadata } from "next";
import { LiveHome } from "@/components/live/live-home";

export const metadata: Metadata = {
  title: "Live Mock Interview",
  description: "Book a mock interview with a person, on Google Meet.",
};

export default function LivePage() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <LiveHome />
    </div>
  );
}
