"use client";

import { Check, Mic, Pause } from "lucide-react";
import { useState } from "react";
import { finishInterview, type Interview } from "@/lib/interviews";
import { useVoiceCall } from "@/lib/use-voice-call";
import type { InterviewEvent } from "@/lib/voice-client";
import { STATUS, Transcript } from "../transcript";
import { Bar } from "../ui";

const RULES = [
  "Answer out loud, as you would in a real interview.",
  "Mate asks one question after another, and doesn’t tell you how you did. You see your scores at the end.",
  "You can say “repeat”, “I don’t know” or “skip”.",
  "Every answer is saved, so you can pause and continue later.",
];

/** The interview itself. `onFinish` is called when it is over and the results can be shown. */
export function InterviewRoom({ interview, onFinish }: { interview: Interview; onFinish: () => Promise<void> }) {
  const [now, setNow] = useState<Extract<InterviewEvent, { stage: "asking" }> | null>(null);
  const [problem, setProblem] = useState("");
  const { status, messages, error, toggle } = useVoiceCall({
    opening: () => ({ kind: "interview", data: { id: interview.id } }),
    onInterview: (event) => (event.stage === "finished" ? void onFinish() : setNow(event)),
  });
  const on = status !== "idle";
  const answered = now ? now.number - 1 : interview.answers.length;

  async function finish() {
    const left = interview.total - answered;
    if (!window.confirm(`Finish now? ${left} ${left === 1 ? "question" : "questions"} will be left out.`)) return;
    try {
      await finishInterview(interview.id);
      await onFinish();
    } catch (cause) {
      setProblem(String(cause instanceof Error ? cause.message : cause));
    }
  }

  return (
    <div className="mt-8 max-w-3xl">
      <Bar value={answered} total={interview.total} label="Questions answered" />
      <section aria-label="Interview" className="mt-5 overflow-hidden rounded-xl border border-line">
        <div className="flex items-center gap-2.5 border-b border-line bg-surface py-2.5 pl-5 pr-2.5 text-sm">
          <span className={`size-2 rounded-full ${STATUS[status].dot}`} aria-hidden />
          <span className="font-medium">Mate</span>
          <span role="status" className="flex-1 text-muted">{STATUS[status].label}</span>
          <button type="button" onClick={toggle} className={`flex h-10 items-center gap-2 rounded-lg px-4 text-[15px] font-medium ${on ? "border border-line bg-bg hover:bg-raised" : "bg-accent text-on-accent hover:opacity-90"}`}>
            {on ? <Pause size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
            {on ? "Pause" : answered || now ? "Continue" : "Start interview"}
          </button>
        </div>

        <div className="px-5 py-6 sm:px-6">
          {now ? (
            <>
              <p className="text-sm text-muted">Question {now.number} of {now.total}, {now.topic}</p>
              <h2 className="mt-1.5 text-balance text-2xl font-semibold leading-snug tracking-tight">{now.question}</h2>
            </>
          ) : (
            <ul className="space-y-3">
              {RULES.map((rule) => (
                <li key={rule} className="flex gap-3 leading-relaxed"><Check size={18} aria-hidden className="mt-1 shrink-0 text-done" /> {rule}</li>
              ))}
            </ul>
          )}
        </div>

        {(error || problem || messages.length > 0) && <Transcript messages={messages} error={error || problem} className="max-h-72 border-t border-line px-5 py-4 sm:px-6" />}
        <p className="border-t border-line px-5 py-2.5 text-xs text-faint sm:px-6">AI-generated voice, questions and scores. Your microphone is on until you press Pause. What you both say is saved on this computer and checked by a second model.</p>
      </section>
      {answered > 0 && (
        <button type="button" onClick={finish} className="mt-5 h-10 rounded-lg border border-line px-4 text-[15px] font-medium hover:bg-raised">Finish and see my results</button>
      )}
    </div>
  );
}
