import type { Metadata } from "next";
import { VoiceAgent } from "@/components/voice-agent";

export const metadata: Metadata = {
  title: "Voice Agent",
  description: "Talk out loud with an AI voice agent and read the conversation as it happens.",
};

export default function VoicePage() {
  return <VoiceAgent />;
}
