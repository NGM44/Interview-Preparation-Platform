"use client";

import { AudioLines, X } from "lucide-react";
import { useMeteredCall } from "@/lib/use-metered-call";
import type { Page } from "@/lib/voice-client";
import { Upgrade } from "./plan";
import { STATUS, Transcript } from "./transcript";

/** Turns on a voice agent that has read this page, so the reader can ask about it out loud. Sits in the reader bar. */
export function Mate({ page }: { page: Page }) {
  const { status, messages, error, toggle, dismissError, outOfTime, dismissOutOfTime, minutesLeft } = useMeteredCall({ opening: () => ({ kind: "page", data: page }) });
  const on = status !== "idle";
  const close = () => {
    dismissError();
    dismissOutOfTime();
  };

  return (
    <>
      <button
        type="button"
        aria-pressed={on}
        onClick={toggle}
        title={on ? "Turn Mate off" : "Ask about this page out loud"}
        className={`flex h-9 items-center gap-2 rounded-full border px-3 text-sm font-medium sm:px-4 ${on ? "border-accent bg-accent-soft text-accent" : "border-line hover:bg-raised"}`}
      >
        <AudioLines size={16} aria-hidden />
        <span className="max-sm:sr-only">Mate</span>
      </button>

      {(on || error || outOfTime) && (
        <section aria-label="Mate" className="absolute bottom-full right-3 mb-3 flex max-h-[min(24rem,60dvh)] w-80 max-w-[calc(100vw-1.5rem)] flex-col rounded-xl border border-line bg-bg shadow-lg sm:right-5">
          <div className="flex items-center gap-2.5 border-b border-line py-1.5 pl-4 pr-1.5 text-sm">
            <span className={`size-2 rounded-full ${STATUS[status].dot}`} aria-hidden />
            <span className="font-medium">Mate</span>
            <span role="status" className="flex-1 text-muted">{STATUS[status].label}</span>
            <button type="button" aria-label={on ? "Turn Mate off" : "Close"} onClick={on ? toggle : close} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text">
              <X size={16} />
            </button>
          </div>
          {outOfTime && <Upgrade to="premium" title="Your free time with Mate is used up" className="m-3 overflow-y-auto">You get more next month. With Premium, there is no time limit.</Upgrade>}
          {(on || error || messages.length > 0) && <Transcript messages={messages} error={error} hint={on ? "Keep reading. When something isn’t clear, just ask out loud." : undefined} className="px-4 py-3.5" />}
          {!outOfTime && <p className="border-t border-line px-4 py-2 text-xs text-faint">{minutesLeft !== null && `${minutesLeft} min left this month. `}AI-generated voice. Your microphone is on while Mate is on. What you both say is saved on this computer and checked by a second model.</p>}
        </section>
      )}
    </>
  );
}
