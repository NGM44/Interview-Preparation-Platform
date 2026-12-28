import { readFileSync } from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";

export type Heading = { id: string; text: string };

const WORDS_PER_MINUTE = 200;

/** The MDX source, with the reading time and "On this page" headings derived from it. */
export function getLessonSource(topic: string, slug: string): { source: string; headings: Heading[]; minutes: number } {
  const raw = readFileSync(path.join(process.cwd(), "content", topic, `${slug}.mdx`), "utf8");
  const slugger = new GithubSlugger(); // same slugger rehype-slug uses, so ids match

  const headings = [...raw.replace(/```[\s\S]*?```/g, "").matchAll(/^## (.+)$/gm)].map(([, title]) => {
    const text = title.replace(/[`*]/g, "").trim();
    return { id: slugger.slug(text), text };
  });

  const words = raw.split(/\s+/).filter((w) => /[a-z]/i.test(w)).length;
  return { source: raw, headings, minutes: Math.max(2, Math.round(words / WORDS_PER_MINUTE)) };
}
