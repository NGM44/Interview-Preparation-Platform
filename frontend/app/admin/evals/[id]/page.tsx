import type { Metadata } from "next";
import { EvalSession } from "@/components/admin/eval-session";
import { Breadcrumb } from "@/components/breadcrumb";

export const metadata: Metadata = {
  title: "Evals",
  description: "One voice session, and what the judge thinks of it.",
  robots: { index: false, follow: false },
};

export default async function EvalSessionPage({ params }: PageProps<"/admin/evals/[id]">) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-10 sm:px-8">
      <Breadcrumb above={[{ href: "/admin/evals", name: "Evals" }]} here="Session" />
      <EvalSession key={id} id={id} />
    </div>
  );
}
