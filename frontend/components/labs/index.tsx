import type { ComponentType } from "react";
import type { LabSlug } from "@/content/labs";
import { AgentLoopLab } from "./agent-loop-lab";
import { ChunkingLab } from "./chunking-lab";
import { EmbeddingsLab } from "./embeddings-lab";
import { HybridLab } from "./hybrid-lab";
import { InjectionLab } from "./injection-lab";
import { StarLab } from "./star-lab";
import { StoryBankLab } from "./story-bank-lab";

export const labComponents: Record<LabSlug, ComponentType> = {
  chunking: ChunkingLab,
  embeddings: EmbeddingsLab,
  "hybrid-search": HybridLab,
  "star-checker": StarLab,
  "story-bank": StoryBankLab,
  "agent-loop": AgentLoopLab,
  "prompt-injection": InjectionLab,
};

/** Labs lay themselves out by the width they are given, so they fit a full page or part of one. */
export function LabView({ slug }: { slug: LabSlug }) {
  const Lab = labComponents[slug];
  return <div className="@container"><Lab /></div>;
}
