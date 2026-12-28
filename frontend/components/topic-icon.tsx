import { FileSearch, MessagesSquare, Workflow } from "lucide-react";
import type { TopicSlug } from "@/content/curriculum";

const icons = { rag: FileSearch, behaviour: MessagesSquare, agents: Workflow };

export function TopicIcon({ topic, size }: { topic: TopicSlug; size: number }) {
  const Icon = icons[topic];
  return <Icon size={size} aria-hidden className="shrink-0" />;
}
