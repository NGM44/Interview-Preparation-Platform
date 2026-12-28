"use client";

import { useState } from "react";
import type { Mock } from "@/content/students";
import { getTopic } from "@/content/curriculum";
import { cleared, daysAgo, overall, PASS_MARK, skills } from "@/lib/students";

const MAX = 10;

/** Overall score of each mock, against the pass mark. Hover or focus a mock for its four skills. */
export function ScoreChart({ mocks }: { mocks: Mock[] }) {
  const [active, setActive] = useState<number | null>(null);
  const x = (i: number) => ((i + 0.5) / mocks.length) * 100;
  const y = (score: number) => (score / MAX) * 100;
  const shown = active === null ? null : mocks[active];

  return (
    <div>
      <div className="relative ml-6 mr-14 h-48" onPointerLeave={() => setActive(null)}>
        {[0, 5, 10].map((tick) => (
          <div key={tick} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${y(tick)}%` }}>
            <span className="absolute -left-6 -top-2 w-4 text-right text-xs leading-4 tabular-nums text-faint">{tick}</span>
          </div>
        ))}

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible" fill="none">
          <line x1="0" x2="100" y1={100 - y(PASS_MARK)} y2={100 - y(PASS_MARK)} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
          <polyline points={mocks.map((m, i) => `${x(i)},${100 - y(overall(m))}`).join(" ")} stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="absolute -right-14 w-12 translate-y-1/2 text-xs text-muted" style={{ bottom: `${y(PASS_MARK)}%` }}>Pass {PASS_MARK}</span>

        {mocks.map((mock, i) => (
          <button
            key={mock.daysAgo}
            type="button"
            aria-label={`Mock ${i + 1}, ${getTopic(mock.topic)?.name}, ${daysAgo(mock.daysAgo)}. Overall ${overall(mock).toFixed(1)} out of ${MAX}, ${cleared(mock) ? "cleared" : "not cleared"}. ${skills.map((s) => `${s.name} ${mock.scores[s.key]}`).join(", ")}.`}
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onClick={() => setActive(i)}
            className="absolute inset-y-0 cursor-default rounded-md"
            style={{ left: `${(i / mocks.length) * 100}%`, width: `${100 / mocks.length}%` }}
          >
            {active === i && <span className="absolute inset-y-0 left-1/2 w-px bg-faint" />}
            <span
              className={`absolute left-1/2 size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-accent ring-2 ring-bg ${cleared(mock) ? "bg-accent" : "bg-bg"}`}
              style={{ bottom: `${y(overall(mock))}%` }}
            />
            {i === mocks.length - 1 && active === null && (
              <span className="absolute left-1/2 mb-3 -translate-x-1/2 text-[13px] font-semibold" style={{ bottom: `${y(overall(mock))}%` }}>{overall(mock).toFixed(1)}</span>
            )}
            <span className="absolute left-1/2 top-full mt-2 -translate-x-1/2 text-xs tabular-nums text-faint">{i + 1}</span>
          </button>
        ))}

        {shown && active !== null && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 w-48 rounded-lg border border-line bg-bg p-3 text-[13px] shadow-lg"
            style={x(active) < 50 ? { left: `calc(${x(active)}% + 0.75rem)` } : { right: `calc(${100 - x(active)}% + 0.75rem)` }}
          >
            <p className="text-muted">{getTopic(shown.topic)?.name}, {daysAgo(shown.daysAgo)}</p>
            <p className="mt-1"><span className="text-lg font-semibold">{overall(shown).toFixed(1)}</span> overall</p>
            <dl className="mt-1.5 space-y-0.5">
              {skills.map((s) => (
                <div key={s.key} className="flex justify-between gap-3">
                  <dt className="text-muted">{s.name}</dt>
                  <dd className="font-medium tabular-nums">{shown.scores[s.key]}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      <p className="mt-8 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
        <span className="flex items-center gap-2"><span className="size-3 rounded-full border-2 border-accent bg-accent" /> All four skills at {PASS_MARK} or more</span>
        <span className="flex items-center gap-2"><span className="size-3 rounded-full border-2 border-accent" /> Not cleared yet</span>
      </p>
    </div>
  );
}

export function MockTable({ mocks }: { mocks: Mock[] }) {
  return (
    <details className="min-w-0 text-[13px] xl:col-span-2">
      <summary className="w-fit font-medium text-accent hover:underline">Show every mock as a table</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left tabular-nums">
          <thead className="text-muted">
            <tr className="border-b border-line">
              {["Mock", "Topic", "When", ...skills.map((s) => s.name), "Overall", "Cleared", "Redone"].map((h) => <th key={h} scope="col" className="py-2 pr-3 align-bottom font-normal">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {mocks.map((m, i) => (
              <tr key={m.daysAgo} className="border-b border-line last:border-0">
                <td className="py-2 pr-3">{i + 1}</td>
                <td className="pr-3">{getTopic(m.topic)?.name}</td>
                <td className="whitespace-nowrap pr-3">{daysAgo(m.daysAgo)}</td>
                {skills.map((s) => <td key={s.key} className="pr-3">{m.scores[s.key]}</td>)}
                <td className="pr-3 font-medium">{overall(m).toFixed(1)}</td>
                <td className="pr-3">{cleared(m) ? "Yes" : "No"}</td>
                <td>{m.redone ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
