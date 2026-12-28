"use client";

import { Wallet as WalletIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePoints, watchPoints } from "@/lib/points";
import styles from "./wallet.module.css";

/** A Futurense coin. */
export const Coin = ({ size }: { size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden className="shrink-0">
    <circle cx="12" cy="12" r="12" fill="var(--gold)" />
    <circle cx="12" cy="12" r="9.5" stroke="var(--on-gold)" strokeOpacity="0.35" />
    <path d="M9.75 17V7.5h5.5M9.75 12h4.5" stroke="var(--on-gold)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const POINTS_PER_COIN = 2;
const centre = (box: DOMRect) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

type Flying = { id: number; points: number; path: Record<string, string> };

/** The learner's points. New ones fly here as coins, and each coin is counted when it lands. */
export function Wallet() {
  const total = usePoints();
  const icon = useRef<HTMLSpanElement>(null);
  const nextId = useRef(0);
  const [flying, setFlying] = useState<Flying[]>([]);
  const [landed, setLanded] = useState(0);

  useEffect(
    () =>
      watchPoints((points, box) => {
        if (!icon.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const from = centre(box);
        const to = centre(icon.current.getBoundingClientRect());
        const count = Math.ceil(points / POINTS_PER_COIN);
        const coins = Array.from({ length: count }, (_, i) => {
          const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
          return {
            id: nextId.current++,
            points: Math.min(POINTS_PER_COIN, points - i * POINTS_PER_COIN),
            path: {
              left: `${from.x}px`,
              top: `${from.y}px`,
              "--delay": `${i * 90}ms`,
              "--burst-x": `${Math.cos(angle) * 48}px`,
              "--burst-y": `${Math.sin(angle) * 48}px`,
              "--to-x": `${to.x - from.x}px`,
              "--to-y": `${to.y - from.y}px`,
            },
          };
        });
        setFlying((others) => [...others, ...coins]);
      }),
    [],
  );

  const land = (id: number) => {
    setFlying((coins) => coins.filter((coin) => coin.id !== id));
    setLanded((n) => n + 1);
  };

  const inTheAir = flying.reduce((sum, coin) => sum + coin.points, 0);

  return (
    <>
      <p title="Futurense points" className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm font-medium tabular-nums">
        <span ref={icon} key={landed} className={landed ? styles.landed : ""}>
          <WalletIcon size={17} aria-hidden />
        </span>
        <span className="sr-only">Futurense points: </span>
        {total - inTheAir}
      </p>
      {flying.map((coin) => (
        <span key={coin.id} aria-hidden className={styles.coin} style={coin.path} onAnimationEnd={(e) => e.target === e.currentTarget && land(coin.id)}>
          <span className={styles.arc}><Coin size={40} /></span>
        </span>
      ))}
    </>
  );
}
