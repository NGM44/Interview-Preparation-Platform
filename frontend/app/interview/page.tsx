import type { Metadata } from "next";
import { InterviewHome } from "@/components/interview/home";

export const metadata: Metadata = {
  title: "Mock AI Interview",
  description: "Upload a job description, and get interviewed for that job out loud.",
};

export default function MockInterviewPage() {
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">Mock AI Interview</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
        Upload a job description. Mate prepares questions for that job, verifies them, and interviews you out loud. You see your scores at the end.
      </p>
      <InterviewHome />
    </div>
  );
}
