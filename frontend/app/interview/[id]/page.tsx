import type { Metadata } from "next";
import { Breadcrumb } from "@/components/breadcrumb";
import { InterviewPage } from "@/components/interview/interview";

export const metadata: Metadata = { title: "Mock AI Interview", description: "Your interview, and how you did." };

export default async function OneInterviewPage({ params }: PageProps<"/interview/[id]">) {
  const { id } = await params;
  return (
    <div className="max-w-7xl px-5 pb-24 pt-8 sm:px-8">
      <Breadcrumb above={[{ href: "/interview", name: "Mock AI Interview" }]} here="Interview" />
      <InterviewPage key={id} id={id} />
    </div>
  );
}
