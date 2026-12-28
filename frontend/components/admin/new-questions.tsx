"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { decide, faults, useBank, type Bank, type NewQuestion } from "@/lib/bank";
import { messageOf } from "@/lib/server";

const STATES: Record<NewQuestion["state"], { label: string; tone: string }> = {
  unsure: { label: "Waiting for you", tone: "text-warn" },
  judging: { label: "Being judged…", tone: "text-muted" },
  ready: { label: "Passed the judge", tone: "text-done" },
  approved: { label: "Approved", tone: "text-done" },
  rejected: { label: "Rejected", tone: "text-hard" },
};
const FILTERS = [
  { name: "All", states: Object.keys(STATES) },
  { name: "Waiting for you", states: ["unsure"] },
  { name: "In use", states: ["ready", "approved"] },
  { name: "Rejected", states: ["rejected"] },
];

const share = ({ known, needed }: Bank["month"]) => (needed ? Math.round((known / needed) * 100) : null);
const dayOf = (seconds: number) => new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");

function Totals({ bank: { month, before, questions } }: { bank: Bank }) {
  const waiting = questions.filter((q) => q.state === "unsure").length;
  const [now, then] = [share(month), share(before)];
  const tiles = [
    { label: "Questions we already had", value: now === null ? "–" : `${now}%`, note: now === null ? "No interviews in the last 30 days" : `${month.known} of ${month.needed} in 30 days${then === null ? "" : `. ${then}% in the 30 before`}` },
    { label: "Web searches paid for", value: month.searches, note: `${month.avoided} avoided in 30 days` },
    { label: "Waiting for you", value: waiting, note: waiting ? "The judge had doubts, so they are not used again" : "Nothing to decide" },
  ];
  return (
    <dl className="mt-7 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col bg-surface p-4 sm:p-5">
          <dt className="text-sm text-muted">{tile.label}</dt>
          <dd className="mt-1 text-3xl font-semibold tabular-nums">{tile.value}</dd>
          <dd className="mt-1 text-[13px] leading-snug text-muted">{tile.note}</dd>
        </div>
      ))}
    </dl>
  );
}

function Details({ q, onChange }: { q: NewQuestion; onChange: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function choose(decision: Parameters<typeof decide>[1]) {
    setBusy(true);
    setProblem("");
    try {
      await decide(q.id, decision);
      await onChange();
    } catch (cause) {
      setProblem(messageOf(cause));
    }
    setBusy(false);
  }

  const button = "h-9 rounded-lg border border-line px-3.5 text-sm font-medium hover:bg-raised disabled:opacity-50";
  return (
    <div className="space-y-4 text-[15px] leading-relaxed">
      {q.verdict?.faults.map((fault) => (
        <p key={fault.explanation}><span className="font-medium text-warn">{faults[fault.kind] ?? fault.kind}.</span> {fault.explanation}</p>
      ))}
      {q.failed && <p className="text-hard">The judge could not look at it: {q.failed}</p>}
      <div>
        <h3 className="text-sm text-muted">A full answer</h3>
        <ul className="mt-1.5 space-y-2.5">
          {q.points.map((point, n) => {
            const proof = q.verdict?.proof[n];
            return (
              <li key={point} className="flex gap-2.5">
                <Check size={16} aria-label={proof ? "Found in a source" : "Not found in a source"} className={`mt-1 shrink-0 ${proof ? "text-done" : "text-faint"}`} />
                <span>{point}{proof && <span className="mt-0.5 block text-[13px] text-muted">Source: “{proof}”</span>}</span>
              </li>
            );
          })}
        </ul>
      </div>
      {q.trap && <p><span className="text-sm text-muted">Common mistake:</span> {q.trap}</p>}
      <p className="text-sm text-muted">
        Needed to check: {q.brief}
        {q.sources.map((url) => <span key={url}>{" · "}<a href={url} target="_blank" rel="noreferrer" className="text-accent hover:underline">{siteOf(url)}</a></span>)}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {q.state !== "approved" && <button type="button" disabled={busy} onClick={() => choose("approve")} className={button}>Approve</button>}
        {q.state !== "rejected" && <button type="button" disabled={busy} onClick={() => choose("reject")} className={button}>Reject</button>}
        {q.state !== "judging" && <button type="button" disabled={busy} onClick={() => choose("judge")} className={`${button} text-muted`}>Judge again</button>}
        {problem && <p role="alert" className="text-sm text-hard">{problem}</p>}
      </div>
    </div>
  );
}

/** Questions that interviews needed and we did not have: what the judge said, and what an expert decides. */
export function NewQuestions() {
  const { data: bank, error, loading, reload } = useBank();
  const [filter, setFilter] = useState(FILTERS[0]);

  if (error) return <p role="alert" className="mt-8 text-hard">{error}</p>;
  if (loading) return <p className="mt-8 text-muted">Loading…</p>;
  if (!bank) return <p role="alert" className="mt-8 text-hard">The server is running an older version. Restart it, then try again.</p>;
  if (!bank.month.needed && !bank.questions.length) return <p className="mt-8 text-muted">Nothing yet. Prepare a mock interview from a job description, and the questions we did not have show up here.</p>;

  const shown = bank.questions.filter((q) => filter.states.includes(q.state));
  return (
    <>
      <Totals bank={bank} />

      <div className="mt-9 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">New questions</h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Which questions to show">
          {FILTERS.map((f) => (
            <button key={f.name} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`h-8 rounded-full border px-3 text-[13px] ${filter === f ? "border-accent bg-accent-soft text-text" : "border-line text-muted hover:text-text"}`}>
              {f.name} {bank.questions.filter((q) => f.states.includes(q.state)).length}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
        {shown.map((q) => (
          <li key={q.id} className="border-t border-line first:border-t-0">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-start gap-4 px-4 py-3.5 hover:bg-raised/60 sm:px-5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug">{q.question}</span>
                  <span className="mt-1 block text-[13px] text-muted">{[q.topic, dayOf(q.created), q.origin === "web" ? "from the web" : "from our lessons", q.used ? `used again ${q.used} ${q.used === 1 ? "time" : "times"}` : "not used again yet", q.old && "to be checked again"].filter(Boolean).join(", ")}</span>
                  <span className={`mt-1 block text-[13px] sm:hidden ${STATES[q.state].tone}`}>{STATES[q.state].label}</span>
                </span>
                <span className={`shrink-0 text-sm max-sm:hidden ${STATES[q.state].tone}`}>{STATES[q.state].label}</span>
                <ChevronDown size={16} aria-hidden className="mt-1 shrink-0 text-faint transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-4 pb-5 pt-1 sm:px-5"><Details q={q} onChange={reload} /></div>
            </details>
          </li>
        ))}
        {!shown.length && <li className="px-5 py-4 text-muted">None.</li>}
      </ul>

      {bank.gaps.length > 0 && (
        <>
          <h2 className="mt-9 text-lg font-semibold">What our lessons don’t cover</h2>
          <p className="mt-1 text-[15px] text-muted">Looked up on the web in the last 90 days, most often first. A lesson about it saves the search.</p>
          <ol className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
            {bank.gaps.map((gap) => (
              <li key={gap.brief} className="flex items-baseline gap-4 border-t border-line px-4 py-3 first:border-t-0 sm:px-5">
                <span className="min-w-0 flex-1 text-[15px]">{gap.brief} <span className="text-[13px] text-muted">{gap.topic}</span></span>
                <span className="shrink-0 text-sm tabular-nums text-muted">{gap.times} {gap.times === 1 ? "time" : "times"}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
