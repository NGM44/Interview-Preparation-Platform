"use client";

import { Check, CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { createStore } from "@/lib/store";
import { chip, field, LabNotes, panel, quietButton } from "./kit";

const parts = [
  { key: "situation", name: "Situation", target: 15, ask: "Where were you, and what was going wrong?" },
  { key: "task", name: "Task", target: 10, ask: "What were you responsible for?" },
  { key: "action", name: "Action", target: 55, ask: "What did you decide and do, and why?" },
  { key: "result", name: "Result", target: 20, ask: "What changed, and what did you learn?" },
] as const;
type Answer = Record<(typeof parts)[number]["key"], string>;

const empty: Answer = { situation: "", task: "", action: "", result: "" };
const strong: Answer = {
  situation: "Our deploys took 40 minutes, so people saved up changes and released on Fridays. Those big releases caused most of our incidents.",
  task: "I was a backend engineer, not on the platform team. Nobody owned the problem, so I asked my lead for one week to look into it.",
  action: "I timed every step and found that tests took 28 of the 40 minutes. We could have bought a bigger machine, but I chose to split the tests into four parallel groups, because that would keep working as the test suite grew. I also cached the dependencies. Two teammates worried about flaky tests, so I ran the old and new pipelines side by side for a week, and I shared the comparison before switching. When one group kept failing, I traced it to a shared database and gave each group its own.",
  result: "Deploys dropped to 11 minutes. Within a month we went from two releases a week to about two a day, and incidents linked to releases halved. I learned to measure first.",
};
const weak: Answer = {
  situation: "So at my last company we had a really large system with lots of services, and it was built over many years by several teams. There was a gateway, a queue, and various databases, and the whole architecture was quite complex. Deploys were slow, which was a problem for everyone, and we usually had some issues with releases as well.",
  task: "We needed to make things better for the team.",
  action: "We looked at the pipeline and we made various improvements. I helped with a lot of it.",
  result: "It went well and everyone was happy.",
};

const store = createStore<Answer>("curated:star-lab", strong);
const WORDS_PER_MINUTE = 150;
const PRACTICE_SECONDS = 120;
const VAGUE = /\b(various|several|a lot|lots of|stuff|things|usually|always|generally|helped with|was involved|worked on|went well|everyone was happy|kind of|sort of|really|etc)\b/gi;

const countWords = (text: string) => (text.match(/[\p{L}\p{N}'’-]+/gu) ?? []).length;
const matches = (text: string, re: RegExp) => (text.match(re) ?? []).length;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

function review(a: Answer, share: (key: keyof Answer) => number, seconds: number) {
  const all = Object.values(a).join(" ");
  const mine = matches(a.action, /\bI\b/g);
  const ours = matches(a.action, /\bwe\b/gi);
  const vague = [...new Set((all.match(VAGUE) ?? []).map((w) => w.toLowerCase()))];
  return [
    { ok: seconds >= 60 && seconds <= 150, good: "The length suits a spoken answer.", fix: seconds < 60 ? "Too short to judge. Add what you did and why." : "Too long. Cut background first, never the action." },
    { ok: share("action") >= 45, good: "Most of your time goes to what you did.", fix: "The action should be about half of the answer. Say which options you had and what you chose." },
    { ok: share("situation") + share("task") <= 35, good: "The background is short.", fix: "The background takes too long. Keep only what is needed to understand the problem." },
    { ok: mine > ours, good: "Your own part is clear.", fix: `The action says \u201cwe\u201d ${ours} times and \u201cI\u201d ${mine} times. The interviewer is scoring you.` },
    { ok: /\b(because|so that|so I|instead of|rather than|but I|since)\b/i.test(a.action), good: "You explain a reason.", fix: "Add a \u201cbecause\u201d. The reason behind a choice is what shows judgement." },
    { ok: /\d|\b(halved|doubled|twice|half|third|quarter|stopped|no longer)\b/i.test(a.result), good: "The result can be checked.", fix: "Add a number or a before and after. If you only have an estimate, say that it is one." },
    { ok: /\b(learned|learnt|now I|since then|next time|I now)\b/i.test(a.result), good: "You say what you learned.", fix: "End with what you do differently now." },
    { ok: vague.length === 0, good: "No vague wording found.", fix: `Replace the vague words: ${vague.join(", ")}.` },
  ];
}

function Practice() {
  const [elapsed, setElapsed] = useState<number | null>(null);
  const running = elapsed !== null && elapsed < PRACTICE_SECONDS;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed((s) => (s === null ? s : s + 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const done = ((elapsed ?? 0) / PRACTICE_SECONDS) * 100;
  const ends = parts.map((_, i) => parts.slice(0, i + 1).reduce((sum, p) => sum + p.target, 0));
  const now = running ? ends.findIndex((end) => done < end) : -1;

  return (
    <section className={panel}>
      <h2 className="text-lg font-semibold">Now say it out loud</h2>
      <p className="mt-1 text-[15px] leading-relaxed text-muted">Two minutes, without reading. The bar shows which part you should have reached.</p>
      <div className="mt-4 flex gap-1" aria-hidden>
        {parts.map((p, i) => {
          const from = ends[i] - p.target;
          return (
            <div key={p.key} style={{ flexGrow: p.target }} className="basis-0">
              <div className="h-2.5 overflow-hidden rounded-full bg-raised"><div className="h-full bg-accent" style={{ width: `${Math.min(100, Math.max(0, ((done - from) / p.target) * 100))}%` }} /></div>
              <p className={`mt-1.5 text-[13px] ${now === i ? "font-semibold text-accent" : "text-muted"}`}>{p.name[0]}<span className="@max-lg:hidden">{p.name.slice(1)}</span></p>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-4">
        <button type="button" className={quietButton} onClick={() => setElapsed(elapsed === null ? 0 : null)}>{elapsed === null ? "Start the clock" : "Reset"}</button>
        <p className="text-[15px] tabular-nums" role="status">
          {elapsed === null ? "" : running ? `${clock(elapsed)}, now: ${parts[now].name}` : "Time. Did you reach the result?"}
        </p>
      </div>
    </section>
  );
}

export function StarLab() {
  const answer = store.useValue();
  const counts = parts.map((p) => countWords(answer[p.key]));
  const total = counts.reduce((a, b) => a + b, 0);
  const seconds = (total / WORDS_PER_MINUTE) * 60;
  const share = (key: keyof Answer) => (total ? (counts[parts.findIndex((p) => p.key === key)] / total) * 100 : 0);
  const checks = review(answer, share, seconds);
  const passed = checks.filter((c) => c.ok).length;
  const same = (example: Answer) => parts.every((p) => answer[p.key] === example[p.key]);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {([["Strong example", strong], ["Weak example", weak], ["Write my own", empty]] as const).map(([name, example]) => (
          <button key={name} type="button" aria-pressed={same(example)} className={chip(same(example))} onClick={() => store.set(example)}>{name}</button>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 @3xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="space-y-5">
          {parts.map((p, i) => (
            <label key={p.key} className="block">
              <span className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{p.name} <span className="font-normal text-muted @max-lg:hidden">{p.ask}</span></span>
                <span className="shrink-0 text-sm tabular-nums text-muted">{clock((counts[i] / WORDS_PER_MINUTE) * 60)}</span>
              </span>
              <textarea value={answer[p.key]} onChange={(e) => store.set({ [p.key]: e.target.value })} rows={p.key === "action" ? 8 : 4} placeholder={p.ask} className={`${field} mt-2 resize-y py-3 leading-relaxed`} />
            </label>
          ))}
        </section>

        <div className="space-y-6">
          <section className={panel}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold">Balance</h2>
              <p className="text-[15px] tabular-nums text-muted">{clock(seconds)} spoken</p>
            </div>
            <div className="mt-4 space-y-3.5">
              {parts.map((p) => (
                <div key={p.key} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-3 text-[15px]">
                  <span>{p.name}</span>
                  <span className="relative h-3 rounded-full bg-raised">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-300" style={{ width: `${share(p.key)}%` }} />
                    <span className="absolute -inset-y-1 w-0.5 bg-text" style={{ left: `${p.target}%` }} title={`Target ${p.target}%`} />
                  </span>
                  <span className="text-right tabular-nums">{Math.round(share(p.key))}%</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted">The upright line marks the target share from the lesson.</p>
          </section>

          <section className={panel}>
            <h2 className="text-lg font-semibold">{total ? `${passed} of ${checks.length} checks passed` : "Checks"}</h2>
            {total === 0 ? (
              <p className="mt-2 text-[15px] text-muted">Start writing and the checks appear here.</p>
            ) : (
              <ul className="mt-3 space-y-3 text-[15px] leading-snug">
                {[...checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((c) => (
                  <li key={c.good} className="flex gap-3">
                    {c.ok ? <Check size={18} className="shrink-0 text-done" aria-label="Passed" /> : <CircleAlert size={18} className="shrink-0 text-warn" aria-label="To improve" />}
                    <span className={c.ok ? "text-muted" : ""}>{c.ok ? c.good : c.fix}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Practice />
        </div>
      </div>

      <LabNotes
        real="Word counts, timing at 150 words a minute and every check run in this page. Your text stays in this browser and is never sent anywhere."
        simplified="The checks look for words and proportions. They cannot tell whether a story is true, relevant or interesting, so an answer can pass all eight and still be dull. Read it to another person too."
      />
    </>
  );
}
