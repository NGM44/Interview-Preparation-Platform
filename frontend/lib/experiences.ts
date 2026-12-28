import { getExperience } from "@/content/experiences";
import { type PracticeQuestion, vocabulary } from "@/content/practice";
import { getPlan, practiceSets } from "./practice-plan";

/** Every question on the site, by id. */
const library = new Map(practiceSets.flatMap((set) => getPlan(set.slug)!.parts).flatMap((part) => part.questions).map((q) => [q.id, q]));

function findQuestion(id: string): PracticeQuestion {
  const found = library.get(id);
  if (!found) throw new Error(`content/experiences.ts asks for the question "${id}", which doesn't exist.`);
  return found;
}

/** What the voice server needs to ask an experience's questions again. */
export function getClone(slug: string) {
  const experience = getExperience(slug);
  if (!experience) return undefined;
  const { role, company, about } = experience;
  return {
    role,
    company,
    about,
    terms: [company, ...vocabulary],
    rounds: experience.rounds.map(({ questions, ...round }) => ({
      ...round,
      questions: questions.map((q) => {
        const { question, points, trap } = typeof q === "string" ? findQuestion(q) : q;
        return { question, points, trap };
      }),
    })),
  };
}

export type Clone = NonNullable<ReturnType<typeof getClone>>;
