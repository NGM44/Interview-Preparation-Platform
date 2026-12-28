"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { countTalk, usePlan } from "./plan";
import { useVoiceCall } from "./use-voice-call";

/** A voice call that uses up the talk time of the plan, and ends when there is none left. */
export function useMeteredCall(options?: Parameters<typeof useVoiceCall>[0]) {
  const call = useVoiceCall(options);
  const { secondsLeft } = usePlan();
  const [stopped, setStopped] = useState(false);
  const talking = call.status !== "idle" && call.status !== "connecting";

  const spend = useEffectEvent((seconds: number) => {
    countTalk(seconds);
    if (secondsLeft > seconds) return;
    call.toggle();
    setStopped(true);
  });

  useEffect(() => {
    if (!talking) return;
    let last = Date.now();
    const timer = setInterval(() => {
      const now = Date.now(); // a background tab ticks less often than once a second
      spend((now - last) / 1000);
      last = now;
    }, 1000);
    return () => clearInterval(timer);
  }, [talking]);

  function toggle() {
    const refuse = call.status === "idle" && secondsLeft <= 0;
    setStopped(refuse);
    if (!refuse) void call.toggle();
  }

  return {
    ...call,
    toggle,
    /** The reader wants to talk, but has no time left. A larger plan changes that at once. */
    outOfTime: stopped && secondsLeft <= 0,
    dismissOutOfTime: () => setStopped(false),
    /** Null without a limit. */
    minutesLeft: secondsLeft === Infinity ? null : Math.ceil(secondsLeft / 60),
  };
}
