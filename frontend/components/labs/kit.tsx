"use client";

import { useId } from "react";

/** Shared controls, so every lab looks and behaves the same way. */
export const panel = "rounded-xl border border-line bg-surface p-5";
export const chip = (on: boolean) =>
  `rounded-lg border px-3.5 py-2 text-left text-[15px] leading-snug ${on ? "border-accent bg-accent-soft text-text" : "border-line bg-bg text-muted hover:text-text"}`;
export const quietButton = "h-10 rounded-lg border border-line bg-bg px-4 text-[15px] font-medium hover:bg-raised disabled:opacity-50 disabled:cursor-default";
export const field = "w-full rounded-lg border border-line bg-bg px-3.5 text-base outline-none placeholder:text-faint focus:border-accent";

export function Knob({ label, value, min, max, step = 1, unit = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (value: number) => void }) {
  return (
    <label className="block text-[15px]">
      <span className="flex justify-between gap-4">
        <span className="font-medium">{label}</span>
        <output className="tabular-nums">{value.toLocaleString("en")}{unit && ` ${unit}`}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 h-6 w-full accent-accent" />
    </label>
  );
}

export function Choices<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id}>
      <p id={id} className="text-[15px] font-medium">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([key, text]) => (
          <button key={key} type="button" role="radio" aria-checked={value === key} onClick={() => onChange(key)} className={chip(value === key)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-start gap-3 rounded-md py-1.5 text-left">
      <span className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked ? "bg-accent" : "bg-raised"}`}>
        <span className={`size-4 rounded-full transition-transform ${checked ? "translate-x-4 bg-on-accent" : "bg-faint"}`} />
      </span>
      <span className="min-w-0 text-[15px] leading-snug">
        <span className="font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-muted">{hint}</span>}
      </span>
    </button>
  );
}

export function LabNotes({ real, simplified }: { real: string; simplified: string }) {
  return (
    <div className="mt-12 grid gap-x-12 gap-y-6 border-t border-line pt-7 text-[15px] leading-relaxed text-muted @2xl:grid-cols-2">
      <div><h2 className="mb-1.5 font-semibold text-text">What is real here</h2><p>{real}</p></div>
      <div><h2 className="mb-1.5 font-semibold text-text">What is simplified</h2><p>{simplified}</p></div>
    </div>
  );
}
