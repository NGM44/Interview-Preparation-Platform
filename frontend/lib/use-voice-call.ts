"use client";

import { useEffect, useRef, useState } from "react";
import { startCall, type InterviewEvent, type Opening, type PracticeEvent, type Source, type VoiceEvent } from "./voice-client";

export type Status = "idle" | "connecting" | "listening" | "thinking" | "speaking";
export type Message = { role: "user" | "agent"; text: string; sources?: Source[] };

type Options = {
  /** What the agent should know before it starts. Read again each time a call starts. */
  opening?: () => Opening;
  onPractice?: (event: PracticeEvent) => void;
  onInterview?: (event: InterviewEvent) => void;
};

/** One spoken conversation with the agent. Leaving the screen ends it. */
export function useVoiceCall({ opening, onPractice, onInterview }: Options = {}) {
  const [status, setStatus] = useState<Status>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const call = useRef<AbortController | null>(null);
  const send = useRef<((settings: object) => void) | undefined>(undefined);

  useEffect(() => () => call.current?.abort(), []);

  function hangUp() {
    call.current?.abort();
    call.current = null;
    send.current = undefined;
    setStatus("idle");
  }

  async function start() {
    const controller = new AbortController();
    call.current = controller;
    setError("");
    setMessages([]);
    setStatus("connecting");

    function handle(event: VoiceEvent) {
      switch (event.type) {
        case "ready":
        case "interrupt":
          return setStatus("listening");
        case "user":
          setStatus("thinking");
          return setMessages((all) => [...all, { role: "user", text: event.text }]);
        case "agent":
          return setMessages((all) => {
            const last = all.at(-1);
            return last?.role === "agent"
              ? [...all.slice(0, -1), { ...last, text: last.text + event.text }]
              : [...all, { role: "agent", text: event.text }];
          });
        case "again":
          return setMessages((all) => {
            const kept = all.at(-1)?.role === "agent" ? all.slice(0, -1) : all;
            return kept.at(-1)?.role === "user" ? kept.slice(0, -1) : kept;
          });
        case "sources":
          return setMessages((all) => {
            const last = all.at(-1);
            if (last?.role !== "agent") return all;
            const known = last.sources ?? [];
            const added = event.sources.filter((s) => !known.some((k) => k.url === s.url));
            return [...all.slice(0, -1), { ...last, sources: [...known, ...added] }];
          });
        case "practice":
          return onPractice?.(event);
        case "interview":
          return onInterview?.(event);
        case "speaking":
          return setStatus(event.active ? "speaking" : "listening");
        case "error":
          setStatus((now) => (now === "thinking" ? "listening" : now));
          return setError(event.message);
        case "closed": // the server also ends a call after an hour without a word
          return hangUp();
      }
    }

    try {
      const sender = await startCall(handle, controller.signal, opening?.());
      if (!controller.signal.aborted) send.current = sender;
    } catch (cause) {
      if (controller.signal.aborted) return;
      const blocked = cause instanceof DOMException && cause.name === "NotAllowedError";
      setError(blocked ? "Microphone access is blocked. Allow it and try again." : String(cause));
      hangUp();
    }
  }

  /** Changes a setting during the call. `label` marks the moment in the transcript. */
  function change(settings: object, label: string) {
    if (!send.current) return;
    send.current(settings);
    setMessages((all) => [...all, { role: "user", text: label }]);
  }

  return { status, messages, error, change, toggle: () => (call.current ? hangUp() : start()), dismissError: () => setError("") };
}
