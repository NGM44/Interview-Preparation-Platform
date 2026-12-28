"use client";

import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { createStore } from "@/lib/store";
import { chip, field, LabNotes, panel, quietButton } from "./kit";

const signals = ["Ownership", "Collaboration", "Judgement", "Resilience", "Influence", "Growth"] as const;
type Signal = (typeof signals)[number];
type Story = { id: number; title: string; signals: Signal[] };

const samples: Story[] = [
  { id: 1, title: "Cut deploy time from 40 minutes to 11", signals: ["Ownership", "Judgement", "Influence"] },
  { id: 2, title: "Disagreed about splitting a service before launch", signals: ["Collaboration", "Judgement"] },
  { id: 3, title: "Database move that ran four weeks late", signals: ["Resilience"] },
  { id: 4, title: "One error format across four teams", signals: ["Ownership", "Influence", "Collaboration"] },
];
const store = createStore<{ stories: Story[] }>("curated:story-lab", { stories: samples });

const pool: { q: string; signal: Signal }[] = [
  { q: "Tell me about something you improved that nobody asked you to.", signal: "Ownership" },
  { q: "When did you take on work outside your role?", signal: "Ownership" },
  { q: "Tell me about a disagreement with a colleague.", signal: "Collaboration" },
  { q: "Describe working with someone whose style was very different from yours.", signal: "Collaboration" },
  { q: "Tell me about a decision you made without enough information.", signal: "Judgement" },
  { q: "Describe a time you had to choose between two good options.", signal: "Judgement" },
  { q: "Tell me about a deadline you missed.", signal: "Resilience" },
  { q: "Describe a project that went wrong. What did you do next?", signal: "Resilience" },
  { q: "When did you convince people who disagreed with you?", signal: "Influence" },
  { q: "Tell me about leading people who did not report to you.", signal: "Influence" },
  { q: "What is the hardest feedback you have received?", signal: "Growth" },
  { q: "Tell me about a time you changed how you work.", signal: "Growth" },
];
const ROUND = 5;

/** One question for each of five different signals, in random order. */
function drawRound() {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.filter((item, i) => shuffled.findIndex((x) => x.signal === item.signal) === i).slice(0, ROUND);
}

function MockRound({ stories }: { stories: Story[] }) {
  const [round, setRound] = useState<typeof pool>([]);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const at = picks.length;
  const usable = stories.filter((s) => s.title.trim());

  const verdict = (i: number) => {
    const story = usable.find((s) => s.id === picks[i]);
    if (!story) return { ok: false, text: "No story for this one" };
    if (picks.indexOf(picks[i]) < i) return { ok: false, text: `${story.title} (already told in this round)` };
    return story.signals.includes(round[i].signal) ? { ok: true, text: story.title } : { ok: false, text: `${story.title} (not marked for ${round[i].signal.toLowerCase()})` };
  };
  const good = round.filter((_, i) => i < at && verdict(i).ok).length;

  return (
    <section className={`${panel} mt-6`}>
      <h2 className="text-lg font-semibold">Mock round</h2>
      {round.length === 0 ? (
        <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-muted">You get {ROUND} questions, one at a time. Pick the story you would tell. You cannot use the same one twice, just as with one interviewer.</p>
      ) : (
        <ol className="mt-4 space-y-4">
          {round.slice(0, at + 1).map((item, i) => (
            <li key={item.q}>
              <p className="font-medium">{i + 1}. {item.q}</p>
              {i < at ? (
                <p className={`mt-1 flex items-start gap-2 text-[15px] ${verdict(i).ok ? "text-done" : "text-warn"}`}>
                  {verdict(i).ok ? <Check size={17} className="mt-0.5 shrink-0" aria-hidden /> : <X size={17} className="mt-0.5 shrink-0" aria-hidden />} {verdict(i).text}
                </p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {usable.map((s) => <button key={s.id} type="button" className={chip(false)} onClick={() => setPicks([...picks, s.id])}>{s.title}</button>)}
                  <button type="button" className={chip(false)} onClick={() => setPicks([...picks, null])}>I have nothing for this</button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {round.length > 0 && at === round.length && (
        <p className="mt-5 rounded-lg bg-accent-soft px-4 py-3 leading-relaxed" role="status">
          <strong className="font-semibold">{good} of {ROUND} covered.</strong>{" "}
          {good === ROUND ? "Your bank held up. Try again, since the questions change." : "Each miss is a story to write or a signal to add to one you already have."}
        </p>
      )}
      <button type="button" disabled={usable.length === 0} className={`${quietButton} mt-5`} onClick={() => { setRound(drawRound()); setPicks([]); }}>{round.length ? "New round" : "Start a round"}</button>
    </section>
  );
}

export function StoryBankLab() {
  const { stories } = store.useValue();
  const save = (next: Story[]) => store.set({ stories: next });
  const change = (id: number, patch: Partial<Story>) => save(stories.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const covered = (signal: Signal) => stories.filter((s) => s.signals.includes(signal)).length;
  const gaps = signals.filter((s) => covered(s) === 0);
  const thin = signals.filter((s) => covered(s) === 1);

  return (
    <>
      {/* A grid on wide screens. Below that each row wraps into a card, with the signal names on the buttons. */}
      <div className="relative overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full border-collapse text-[15px] @max-[54rem]:block @min-[54rem]:min-w-[52rem]">
          <thead className="@max-[54rem]:hidden">
            <tr>
              <th scope="col" className="px-5 py-4 text-left font-semibold">Story</th>
              {signals.map((s) => <th key={s} scope="col" className="w-[6.25rem] px-1 py-4 text-center font-medium">{s}</th>)}
              <th className="w-12"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody className="@max-[54rem]:block">
            {stories.map((story) => (
              <tr key={story.id} className="border-line @max-[54rem]:flex @max-[54rem]:flex-wrap @max-[54rem]:gap-2 @max-[54rem]:border-b @max-[54rem]:p-4 @min-[54rem]:border-t">
                <td className="@max-[54rem]:w-full @min-[54rem]:py-2.5 @min-[54rem]:pl-4 @min-[54rem]:pr-2"><input aria-label="Story headline" value={story.title} placeholder="Headline, with the result" onChange={(e) => change(story.id, { title: e.target.value })} className={`${field} h-10 text-[15px]`} /></td>
                {signals.map((signal) => {
                  const on = story.signals.includes(signal);
                  return (
                    <td key={signal} className="text-center">
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${story.title || "New story"} shows ${signal.toLowerCase()}`}
                        onClick={() => change(story.id, { signals: on ? story.signals.filter((s) => s !== signal) : [...story.signals, signal] })}
                        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border align-middle @max-[54rem]:px-3 @min-[54rem]:w-9 ${on ? "border-done bg-done text-bg" : "border-line bg-bg hover:border-done"}`}
                      >
                        {on && <Check size={18} strokeWidth={3} aria-hidden />}
                        <span className="@min-[54rem]:hidden">{signal}</span>
                      </button>
                    </td>
                  );
                })}
                <td><button type="button" aria-label={`Remove ${story.title || "story"}`} onClick={() => save(stories.filter((s) => s.id !== story.id))} className="grid size-9 place-items-center rounded-lg text-faint hover:bg-raised hover:text-text"><X size={16} /></button></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="@max-[54rem]:block">
            <tr className="border-line @max-[54rem]:flex @max-[54rem]:flex-wrap @max-[54rem]:gap-x-5 @max-[54rem]:gap-y-1.5 @max-[54rem]:p-4 @min-[54rem]:border-t">
              <th scope="row" className="text-left font-medium text-muted @max-[54rem]:w-full @min-[54rem]:px-5 @min-[54rem]:py-3.5">Stories you can tell</th>
              {signals.map((s) => <td key={s} className={`text-center font-semibold tabular-nums ${covered(s) === 0 ? "text-hard" : covered(s) === 1 ? "text-warn" : "text-done"}`}><span className="font-normal text-muted @min-[54rem]:hidden">{s} </span>{covered(s) || "Gap"}</td>)}
              <td className="@max-[54rem]:hidden" />
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {stories.length < 10 && <button type="button" className={`${quietButton} flex items-center gap-2`} onClick={() => save([...stories, { id: Math.max(0, ...stories.map((s) => s.id)) + 1, title: "", signals: [] }])}><Plus size={16} aria-hidden /> Add a story</button>}
        <button type="button" className={quietButton} onClick={() => save(samples)}>Bring back the examples</button>
      </div>

      <section className="mt-6 rounded-xl bg-accent-soft px-5 py-4 leading-relaxed" aria-live="polite">
        <h2 className="font-semibold">{gaps.length ? `Missing: ${gaps.join(", ").toLowerCase()}` : thin.length ? `Only one story for: ${thin.join(", ").toLowerCase()}` : "Every signal has at least two stories"}</h2>
        <p className="mt-1">
          {gaps.length
            ? "If a question about this comes up, you will be improvising. Look through your last two years for a moment that fits, or see whether a story you already have shows it too."
            : thin.length
              ? "That works until a second question on the same signal arrives. Add a backup when you can."
              : "Good coverage. Now practise telling each one with a different emphasis."}
        </p>
      </section>

      <MockRound stories={stories} />

      <LabNotes
        real="The grid, the gaps and the scoring use your own entries. They are saved in this browser only."
        simplified="A tick means you believe the story shows that signal. Only telling it to someone will prove it. The four starting stories come from the lessons and are made up, so replace them with yours."
      />
    </>
  );
}
