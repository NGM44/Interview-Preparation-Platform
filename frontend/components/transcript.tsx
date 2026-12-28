"use client";

import { useEffect, useRef } from "react";
import type { Message, Status } from "@/lib/use-voice-call";

export const STATUS: Record<Status, { label: string; dot: string }> = {
  idle: { label: "Off", dot: "bg-faint" },
  connecting: { label: "Connecting…", dot: "bg-faint motion-safe:animate-pulse" },
  listening: { label: "Listening", dot: "bg-done" },
  thinking: { label: "Thinking…", dot: "bg-warn motion-safe:animate-pulse" },
  speaking: { label: "Speaking", dot: "bg-accent motion-safe:animate-pulse" },
};

const siteOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** What was said, with links to the web pages Mate used. Scrolls to the newest line. */
export function Transcript({ messages, error, hint, className = "" }: { messages: Message[]; error: string; hint?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [messages]);

  return (
    <div ref={box} aria-live="polite" className={`flex flex-col gap-3 overflow-y-auto overscroll-contain text-[15px] leading-relaxed ${className}`}>
      {error && <p role="alert" className="text-hard">{error}</p>}
      {hint && !messages.length && <p className="text-muted">{hint}</p>}
      {messages.map((message, i) =>
        message.role === "user" ? (
          <p key={i} className="max-w-[85%] self-end rounded-2xl bg-raised px-3.5 py-2">{message.text}</p>
        ) : (
          <div key={i}>
            <p>{message.text}</p>
            {message.sources && (
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                <span className="text-faint">From the web:</span>
                {message.sources.map((s) => (
                  <a key={s.url} href={s.url} title={s.title} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">{siteOf(s.url)}</a>
                ))}
              </p>
            )}
          </div>
        ),
      )}
    </div>
  );
}
