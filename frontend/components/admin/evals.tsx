"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { faults, kinds, scoresOf, useSessions, whenOf, type Kind, type SessionSummary } from "@/lib/evals";

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

function middle(numbers: number[]) {
  const sorted = numbers.toSorted((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
}

function Totals({ sessions }: { sessions: SessionSummary[] }) {
  const checked = sessions.filter((s) => s.state === "checked");
  const scores = checked.map(scoresOf);
  const [generous, strict] = [sum(checked.map((s) => s.opinions.generous)), sum(checked.map((s) => s.opinions.strict))];
  const found = checked.flatMap((s) => s.found);
  const most = Object.keys(faults).toSorted((a, b) => found.filter((f) => f === b).length - found.filter((f) => f === a).length)[0];
  const waits = sessions.flatMap((s) => s.wait ?? []);
  const slowest = Math.max(...sessions.map((s) => s.slowest ?? 0));
  const total = sum(scores.map((s) => s.total));

  const tiles = [
    { label: "Scores the judge agrees with", value: total ? sum(scores.map((s) => s.same)) : "–", of: total && `of ${total}`, note: total ? `${generous} too generous, ${strict} too strict` : "No answers marked yet" },
    { label: "Sessions without faults", value: checked.length ? checked.filter((s) => !s.found.length).length : "–", of: checked.length && `of ${checked.length}`, note: found.length ? `Most often: ${faults[most].toLowerCase()}` : "No faults found" },
    { label: "Usual wait for a reply", value: middle(waits) ?? "–", of: waits.length > 0 && "seconds", note: waits.length ? `${slowest} at worst. From their last word` : "Nothing measured yet" },
  ];
  return (
    <dl className="mt-7 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col bg-surface p-4 sm:p-5">
          <dt className="text-sm text-muted">{tile.label}</dt>
          <dd className="mt-1 text-3xl font-semibold tabular-nums">{tile.value}{tile.of ? <span className="text-lg font-normal text-faint"> {tile.of}</span> : null}</dd>
          <dd className="mt-1 text-[13px] leading-snug text-muted">{tile.note}</dd>
        </div>
      ))}
    </dl>
  );
}

function Scores({ session }: { session: SessionSummary }) {
  const { same, total } = scoresOf(session);
  if (!total) return <span className="text-faint">None</span>;
  return <span className={same < total ? "text-warn" : "text-done"}>{same} of {total} agreed</span>;
}

function Faults({ session: { state, found } }: { session: SessionSummary }) {
  if (state === "checking") return <span className="text-muted">Checking…</span>;
  if (state === "failed") return <span className="text-hard">Could not be checked</span>;
  if (!found.length) return <span className="text-done">None</span>;
  return <span className="text-warn">{faults[found[0]]}{found.length > 1 && `, ${found.length - 1} more`}</span>;
}

/** Every voice session, newest first, and how Mate did overall. */
export function Evals() {
  const { data: sessions, error, loading } = useSessions();
  const [only, setOnly] = useState<Kind | null>(null);

  if (error) return <p role="alert" className="mt-8 text-hard">{error}</p>;
  if (loading) return <p className="mt-8 text-muted">Loading…</p>;
  if (!sessions) return <p role="alert" className="mt-8 text-hard">The server is running an older version. Restart it, then try again.</p>;
  if (!sessions.length) return <p className="mt-8 text-muted">Nothing yet. Talk to Mate in a lesson, a practice or a mock interview, and the session shows up here when it ends.</p>;

  const shown = sessions.filter((s) => !only || s.kind === only);
  const chip = (on: boolean) => `h-8 rounded-full border px-3 text-[13px] ${on ? "border-accent bg-accent-soft text-text" : "border-line text-muted hover:text-text"}`;
  return (
    <>
      <div className="mt-7 flex flex-wrap gap-1.5" role="group" aria-label="Which sessions to show">
        <button type="button" aria-pressed={!only} onClick={() => setOnly(null)} className={chip(!only)}>All {sessions.length}</button>
        {(Object.keys(kinds) as Kind[]).map((kind) => {
          const count = sessions.filter((s) => s.kind === kind).length;
          return count > 0 && <button key={kind} type="button" aria-pressed={only === kind} onClick={() => setOnly(only === kind ? null : kind)} className={chip(only === kind)}>{kinds[kind]} {count}</button>;
        })}
      </div>
      <Totals sessions={shown} />
      <div className="mt-7 overflow-hidden rounded-xl border border-line bg-surface">
        <table className="w-full text-left text-[15px]">
          <thead className="text-[13px] text-muted max-md:sr-only">
            <tr>
              <th scope="col" className="py-2.5 pl-4 font-normal sm:pl-5">Session</th>
              <th scope="col" className="px-3 font-normal">Faults</th>
              <th scope="col" className="px-3 font-normal max-md:hidden">Scores</th>
              <th scope="col" className="px-3 font-normal max-lg:hidden">Usual wait</th>
              <th scope="col" className="pr-4 sm:pr-5"><span className="sr-only">Details</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((session) => (
              <tr key={session.id} className="relative border-t border-line hover:bg-raised/60 max-md:first:border-t-0">
                <td className="py-3 pl-4 sm:pl-5">
                  <span className="block font-medium">{session.title}</span>
                  <span className="mt-0.5 block text-[13px] text-muted">{[kinds[session.kind], session.name, whenOf(session)].filter(Boolean).join(", ")}</span>
                </td>
                <td className="px-3"><Faults session={session} /></td>
                <td className="px-3 tabular-nums max-md:hidden"><Scores session={session} /></td>
                <td className="px-3 tabular-nums max-lg:hidden">{session.wait === null ? <span className="text-faint">–</span> : `${session.wait} s`}</td>
                <td className="pr-4 text-right sm:pr-5">
                  {/* Stretched over the row, so a click anywhere on it opens the session. */}
                  <Link href={`/admin/evals/${session.id}`} aria-label={`Details of ${session.title}, ${whenOf(session)}`} className="inline-flex size-9 items-center justify-center after:absolute after:inset-0">
                    <ChevronRight size={16} aria-hidden className="text-faint" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
