"use client";

import { useEffect, useRef } from "react";
import { useMeteredCall } from "@/lib/use-metered-call";
import type { Status } from "@/lib/use-voice-call";
import { Upgrade } from "./plan";
import styles from "./voice-agent.module.css";

const LABELS: Record<Status, string> = {
  idle: "Tap to talk",
  connecting: "Connecting…",
  listening: "Listening",
  thinking: "Thinking…",
  speaking: "Speaking",
};

export function VoiceAgent() {
  const { status, messages, error, toggle, outOfTime, minutesLeft } = useMeteredCall();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  return (
    <div className={styles.call}>
      <h1 className="sr-only">Voice Agent</h1>
      <section className={styles.transcript} aria-live="polite">
        {messages.map((message, i) => (
          <p key={i} className={styles[message.role]}>
            {message.text}
          </p>
        ))}
        <div ref={end} />
      </section>

      <div className={styles.controls}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {outOfTime && <Upgrade to="premium" title="Your free time with Mate is used up" className="mb-6 text-left">You get more next month. With Premium, there is no time limit.</Upgrade>}
        <button
          type="button"
          className={`${styles.orb} ${styles[status] ?? ""}`}
          onClick={toggle}
          aria-label={status === "idle" ? "Start talking" : "End conversation"}
        />
        <p className={styles.status}>{LABELS[status]}</p>
        <p className={styles.note}>{minutesLeft !== null && `${minutesLeft} min left this month. `}{status === "idle" ? "AI-generated voice. What you both say is saved on this computer and checked by a second model." : "Tap to end"}</p>
      </div>
    </div>
  );
}
