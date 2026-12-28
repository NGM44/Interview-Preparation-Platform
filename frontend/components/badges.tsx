"use client";

import { AudioLines, BriefcaseBusiness, Check, FileSearch, Footprints, ListChecks, MessagesSquare, Trophy, Workflow, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { collected, useBadges, type Badge, type BadgeId } from "@/lib/badges";
import { usePlan } from "@/lib/plan";
import { useHydrated } from "@/lib/store";
import styles from "./badges.module.css";

const icons: Record<BadgeId, LucideIcon> = {
  "first-lesson": Footprints,
  rag: FileSearch,
  behaviour: MessagesSquare,
  agents: Workflow,
  "curated-30": ListChecks,
  practice: AudioLines,
  "first-interview": BriefcaseBusiness,
  "strong-interview": Trophy,
};

const HEXAGON = "M50 9 86 29.5V70.5L50 91 14 70.5V29.5Z";

/** How much of the drawing stays empty. The first step always shows, and an unfinished badge never looks full. */
const unfilled = (value: number, goal: number) => `${value <= 0 ? 100 : value >= goal ? 0 : 82 - (value / goal) * 64}%`;

/** The badge itself. It fills from `from` when it appears. */
export function Medal({ badge, size, from = 0 }: { badge: Badge; size: number; from?: number }) {
  const Icon = icons[badge.id];
  const icon = <Icon size={size * 0.38} strokeWidth={1.9} />;
  const level = { "--size": `${size}px`, "--unfilled": unfilled(badge.value, badge.goal), "--unfilled-before": unfilled(from, badge.goal) };
  return (
    <span aria-hidden className={styles.medal} style={level as React.CSSProperties}>
      <span className={styles.empty}>
        <svg viewBox="0 0 100 100" className={styles.shape}>
          <path d={HEXAGON} strokeWidth={15} className={styles.edge} />
          <path d={HEXAGON} strokeWidth={11} className={styles.face} />
        </svg>
        {icon}
      </span>
      <span className={`${styles.full} ${collected(badge) ? styles.collected : ""}`}>
        <svg viewBox="0 0 100 100" className={styles.shape}>
          <path d={HEXAGON} strokeWidth={15} className={styles.face} />
          <path d={HEXAGON} fill="none" stroke="#fff" strokeOpacity={0.4} strokeWidth={2.5} />
        </svg>
        {icon}
      </span>
    </span>
  );
}

/** Every badge, collected or not. Each one links to the place where it fills up. */
export function BadgeShelf({ badges, serverOff }: { badges: Badge[]; serverOff: boolean }) {
  return (
    <ul className="mt-5 grid grid-cols-2 gap-x-2 gap-y-3 rounded-xl border border-line bg-surface p-3 sm:grid-cols-4 sm:p-4">
      {badges.map((badge) => (
        <li key={badge.id}>
          <Link href={badge.href} className="flex h-full flex-col items-center rounded-lg px-2 pb-4 pt-3 text-center hover:bg-raised">
            <Medal badge={badge} size={84} />
            <span className="mt-2.5 font-semibold leading-snug">{badge.name}</span>
            <span className="mb-2 mt-1 text-balance text-sm leading-snug text-muted">{badge.how}</span>
            <span className="mt-auto text-sm font-medium tabular-nums">
              {collected(badge) ? (
                <span className="flex items-center gap-1 text-done"><Check size={15} strokeWidth={2.5} aria-hidden /> Collected</span>
              ) : badge.fromServer && serverOff ? (
                <span className="font-normal text-muted">Can’t check, the server is off</span>
              ) : (
                `${badge.value} of ${badge.goal}`
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const SHOWN_FOR = 7000;

/** Shows a badge filling up when a lesson is completed, and any badge at the moment it is collected. */
export function BadgeToast() {
  const badges = useBadges();
  const { locked } = usePlan();
  const hydrated = useHydrated();
  const [seen, setSeen] = useState<Partial<Record<BadgeId, number>> | null>(null);
  const [shown, setShown] = useState<{ badge: Badge; from: number } | null>(null);

  if (hydrated && (!seen || badges.some((b) => b.value !== seen[b.id]))) {
    setSeen(Object.fromEntries(badges.map((b) => [b.id, b.value])));
    const grown = seen ? badges.filter((b) => b.value > (seen[b.id] ?? 0)) : [];
    const badge = grown.find((b) => b.topic && collected(b)) ?? grown.find(collected) ?? grown.find((b) => b.topic);
    // When a lesson is unmarked again, what the message says is no longer true.
    setShown(badge ? { badge, from: seen?.[badge.id] ?? 0 } : null);
  }

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [shown]);

  const badge = shown?.badge;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-[4.5rem] z-30 mx-auto max-w-88">
      {badge && (
        <div
          key={`${badge.id} ${badge.value}`}
          className="pointer-events-auto flex items-center gap-3.5 rounded-xl border border-line bg-bg py-3 pl-3.5 pr-2 shadow-xl transition duration-300 starting:translate-y-4 starting:opacity-0 motion-reduce:transition-none"
        >
          <Medal badge={badge} size={60} from={shown.from} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">{badge.name} badge{collected(badge) && " collected"}</p>
            <p className="mt-0.5 text-sm leading-snug text-muted">
              {!collected(badge) ? `${badge.value} of ${badge.goal} lessons completed.` : badge.topic && !locked("skillInterview") ? `${locked("industryTalk") ? "Mock interview" : "Real Industry Talk and mock interview"} unlocked.` : "It is on your profile now."}
            </p>
            <Link href="/profile" onClick={() => setShown(null)} className="mt-1 inline-block text-sm font-medium text-accent hover:underline">See your profile</Link>
          </div>
          <button type="button" onClick={() => setShown(null)} aria-label="Close" className="grid size-9 shrink-0 place-items-center self-start rounded-lg text-muted hover:bg-raised hover:text-text"><X size={17} /></button>
        </div>
      )}
    </div>
  );
}
