import { ChevronDown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { coverOf } from "@/lib/covers";
import type { Opinion } from "@/lib/evals";
import { isWeak, WEAK_BELOW, type Answer } from "@/lib/interviews";
import { KeyPoints } from "../key-points";

const siteOf = (link: string) => URL.parse(link)?.hostname.replace(/^www\./, "") ?? link;

const scoreTone = (a: Answer) => `w-12 shrink-0 text-lg font-semibold tabular-nums ${a.score < WEAK_BELOW ? "text-hard" : "text-done"}`;

/** Only the questions and their scores, for plans without feedback. */
export function ScoreList({ answers }: { answers: Answer[] }) {
  return (
    <ul className="divide-y divide-line rounded-xl border border-line">
      {answers.map((a) => (
        <li key={a.id} className="flex items-start gap-4 px-4 py-4 sm:px-5">
          <span className={scoreTone(a)}>{a.score}<span className="text-sm font-normal text-faint">/10</span></span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium leading-snug">{a.question}</span>
            <span className="mt-1 block text-sm text-muted">{a.topic}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Answers with their scores. Each one opens to show what was said and what a full answer has. */
export function AnswerList({ answers, opinions = {} }: { answers: Answer[]; opinions?: Record<string, Opinion> }) {
  const other = (a: Answer) => (opinions[a.id] && opinions[a.id].opinion !== "same" ? opinions[a.id] : null);
  return (
    <ul className="divide-y divide-line rounded-xl border border-line">
      {answers.map((a) => (
        <li key={a.id}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start gap-4 px-4 py-4 hover:bg-surface sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className={scoreTone(a)}>
                {a.score}<span className="text-sm font-normal text-faint">/10</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-snug">{a.question}</span>
                <span className="mt-1 block text-sm text-muted">
                  {a.topic}
                  {a.trained !== null && <span className={isWeak(a) ? "text-warn" : "text-done"}>, {a.trained}/10 in training</span>}
                  {other(a) && <span className="text-warn">, second opinion {other(a)!.score}/10</span>}
                </span>
              </span>
              <ChevronDown size={18} aria-hidden className="mt-0.5 shrink-0 text-faint transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-5 px-4 pb-5 pt-2 sm:pl-[5.25rem] sm:pr-5">
              <Section title="Your answer"><p className="leading-relaxed text-muted">{a.answer}</p></Section>
              {(a.feedback || a.wrong) && (
                <Section title="Feedback"><p className="leading-relaxed">{a.feedback} {a.wrong && <span className="text-hard">{a.wrong}</span>}</p></Section>
              )}
              {other(a) && <Section title={`Second opinion, ${other(a)!.score} out of 10`}><p className="leading-relaxed">{other(a)!.reason} {other(a)!.wrong && <span className="text-hard">{other(a)!.wrong}</span>}</p></Section>}
              <Section title="A full answer"><KeyPoints points={a.points} marks={a.marks} /></Section>
              {a.trap && <Section title="Common mistake"><p className="leading-relaxed">{a.trap}</p></Section>}
              {isWeak(a) && <WhereToLearn answer={a} />}
              {a.sources.length > 0 && (
                <Section title="Verified with">
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                    {a.sources.map((link) => (
                      <a key={link} href={link} title={link} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-accent hover:underline">
                        {siteOf(link)} <ExternalLink size={13} aria-hidden />
                      </a>
                    ))}
                  </p>
                </Section>
              )}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

/** Leads from a weak answer to the lesson that covers it. */
function WhereToLearn({ answer }: { answer: Answer }) {
  const cover = coverOf(answer);
  if (!cover) return null;
  return (
    <Section title={cover.action}>
      <p className="leading-relaxed">
        <Link href={cover.href} className="font-medium text-accent hover:underline">{cover.title}</Link>
        <span className="text-muted">, in <Link href={cover.area.href} className="hover:text-text hover:underline">{cover.area.name}</Link></span>
      </p>
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-1.5 text-sm font-medium text-muted">{title}</h4>
      {children}
    </div>
  );
}
