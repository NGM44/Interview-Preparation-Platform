import type { Metadata } from "next";
import { StudentDashboard } from "@/components/admin/student-dashboard";

export const metadata: Metadata = {
  title: "Students",
  description: "How each learner is doing in mock interviews, and who needs a reminder.",
  robots: { index: false, follow: false },
};

export default function StudentsPage() {
  return <StudentDashboard />;
}
