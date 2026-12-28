import { Check, Circle, CircleDashed } from "lucide-react";
import type { Mark } from "@/lib/voice-client";

const MARKS = {
  full: { icon: Check, tone: "text-done", label: "You said this" },
  partly: { icon: CircleDashed, tone: "text-warn", label: "Partly" },
  missing: { icon: Circle, tone: "text-faint", label: "Missing" },
};

/** The key points of a full answer, and how well the learner's answer covered each one. */
export function KeyPoints({ points, marks, className = "" }: { points: string[]; marks?: Mark[]; className?: string }) {
  return (
    <ol className={`space-y-3 ${className}`}>
      {points.map((point, i) => {
        const mark = marks?.[i] && MARKS[marks[i]];
        const Icon = mark ? mark.icon : Circle;
        return (
          <li key={point} className="flex gap-3 leading-relaxed">
            <Icon size={18} aria-label={mark ? mark.label : "Key point"} className={`mt-1 shrink-0 ${mark ? mark.tone : "text-faint"}`} /> {point}
          </li>
        );
      })}
    </ol>
  );
}
