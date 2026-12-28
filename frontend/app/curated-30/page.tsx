import type { Metadata } from "next";
import { CuratedPage } from "@/components/curated-page";
import { curated30 } from "@/content/curated-lists";

export const metadata: Metadata = {
  title: curated30.name,
  description: "Thirty interview questions on RAG, behavioural rounds and AI agents, each with what a strong answer covers.",
};

export default function Curated30Page() {
  return <CuratedPage list={curated30} />;
}
