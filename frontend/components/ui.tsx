import { Check } from "lucide-react";
import type { Level } from "@/content/curriculum";

const levelTone: Record<Level, string> = { Basic: "text-done", Core: "text-warn", Advanced: "text-hard" };

export const LevelLabel = ({ level }: { level: Level }) => <span className={`font-medium ${levelTone[level]}`}>{level}</span>;

/** How an interview ended. */
export const Outcome = ({ value }: { value: "Offer" | "No offer" }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-medium ${value === "Offer" ? "bg-done-soft text-done" : "bg-raised text-muted"}`}>{value}</span>
);

export function Bar({ value, total, label, className = "" }: { value: number; total: number; label: string; className?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={total} className={`h-1.5 overflow-hidden rounded-full bg-raised ${className}`}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
    </div>
  );
}

/** Numbered circle that becomes a green tick. */
export function DoneButton({ n, done, title, onToggle }: { n: number; done: boolean; title: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={`Mark "${title}" as done`}
      onClick={onToggle}
      className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border text-[13px] font-medium tabular-nums transition-colors ${
        done ? "border-done bg-done text-bg" : "border-line bg-raised text-muted hover:border-done hover:text-done"
      }`}
    >
      {done ? <Check size={17} strokeWidth={3} /> : n}
    </button>
  );
}
