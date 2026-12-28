import type { Metadata } from "next";
import { Profile } from "@/components/profile";

export const metadata: Metadata = {
  title: "Profile",
  description: "Your badges, what to work on, your completed interviews, how far you are in each skill, and every conversation with Mate.",
};

export default function ProfilePage() {
  return <Profile />;
}
