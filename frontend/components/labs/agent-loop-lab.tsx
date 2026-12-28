"use client";

import { useState } from "react";
import { runLoop, type LoopSettings } from "@/lib/agent-sim";
import { Choices, Knob, LabNotes, panel, quietButton, Toggle } from "./kit";

const start: LoopSettings = { carrier: "once", onError: "return", maxSteps: 10, stopRepeats: false, clearOld: false, resultTokens: 800 };
const tones = { good: "bg-done-soft", partial: "bg-warn-soft", bad: "bg-hard-soft" };

export function AgentLoopLab() {
  const [settings, setSettings] = useState(start);
  const [shown, setShown] = useState<number | null>(null); // null = the whole run
  const set = (patch: Partial<LoopSettings>) => {
    setSettings({ ...settings, ...patch });
    setShown(null);
  };

  const run = runLoop(settings);
  const visible = shown === null ? run.steps : run.steps.slice(0, shown);
  const finished = visible.length === run.steps.length;
  const tallest = Math.max(...run.steps.map((s) => s.inputTokens));
  const spent = visible.reduce((sum, s) => sum + s.inputTokens, 0);
  const uncleared = settings.clearOld ? runLoop({ ...settings, clearOld: false }).totalTokens : 0;

  return (
    <div>
      <p className="max-w-3xl text-lg leading-relaxed">The task: <span className="font-medium">“Where is order 8841?”</span> The agent has two tools, get_order and track. Change a setting and the run updates.</p>

      <div className="mt-6 grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <section className={`${panel} space-y-6`}>
          <Choices label="The carrier’s tracking service" value={settings.carrier} onChange={(carrier) => set({ carrier })} options={[["works", "Works"], ["once", "Times out once"], ["always", "Always times out"]]} />
          <Choices label="When a tool fails, your code" value={settings.onError} onChange={(onError) => set({ onError })} options={[["return", "Returns the error to the model"], ["hide", "Returns nothing"], ["crash", "Lets it crash"]]} />
          <Knob label="Step limit" value={settings.maxSteps} min={1} max={20} onChange={(maxSteps) => set({ maxSteps })} />
          <Knob label="Size of each tool result" value={settings.resultTokens} min={100} max={5000} step={100} unit="tokens" onChange={(resultTokens) => set({ resultTokens })} />
          <div className="space-y-2">
            <Toggle label="Stop after three failed repeats" checked={settings.stopRepeats} onChange={(stopRepeats) => set({ stopRepeats })} />
            <Toggle label="Clear old tool results" hint="Keep only the results from the latest step in full." checked={settings.clearOld} onChange={(clearOld) => set({ clearOld })} />
          </div>
        </section>

        <div className="space-y-6">
          <section className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">The run</h2>
              <div className="flex gap-2">
                {!finished && <button type="button" className={quietButton} onClick={() => setShown(null)}>Show all</button>}
                <button type="button" className={quietButton} onClick={() => setShown(finished ? 1 : visible.length + 1)}>{finished ? "Step through it" : "Next step"}</button>
              </div>
            </div>
            <ol className="mt-4 divide-y divide-line">
              {visible.map((step, i) => (
                <li key={i} className="grid grid-cols-[2rem_1fr] gap-x-3 py-3 text-[15px] leading-relaxed">
                  <span className="tabular-nums text-faint">{i + 1}</span>
                  <div className="min-w-0">
                    <p>
                      <span className="font-medium text-accent">{step.results.length ? "Model asks for" : "Model answers"}</span>{" "}
                      <span className={step.results.length ? "break-words font-mono text-sm" : ""}>{step.model}</span>
                    </p>
                    {step.results.map((r) => <p key={r.text} className={r.error ? "text-hard" : "text-muted"}><span className="font-medium">Tool result</span> {r.text}</p>)}
                  </div>
                </li>
              ))}
            </ol>
            {finished && (
              <div className={`mt-3 rounded-lg px-4 py-3.5 leading-relaxed ${tones[run.outcome.kind]}`} role="status">
                <p className="font-semibold">{run.outcome.title}</p>
                <p className="mt-0.5 text-[15px]">{run.outcome.text}</p>
              </div>
            )}
          </section>

          <section className={panel}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-lg font-semibold">Tokens sent on each step</h2>
              <p className="text-[15px] tabular-nums text-muted">{spent.toLocaleString("en")} in total</p>
            </div>
            <div className="mt-5 flex h-36 items-end gap-1.5" role="img" aria-label={`Tokens per step: ${visible.map((s) => s.inputTokens).join(", ")}`}>
              {run.steps.map((step, i) => (
                <div key={i} className="flex h-full max-w-16 flex-1 flex-col justify-end text-center">
                  {i < visible.length && (
                    <>
                      <span className={`mb-1 text-xs tabular-nums text-muted ${run.steps.length > 10 && i % 5 !== 4 && i !== run.steps.length - 1 ? "@max-2xl:hidden" : ""}`}>{(step.inputTokens / 1000).toFixed(1)}k</span>
                      <span className="rounded-t bg-accent" style={{ height: `${(step.inputTokens / tallest) * 82}%` }} />
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-line pt-3 text-sm leading-relaxed text-muted">
              {settings.clearOld && uncleared > run.totalTokens
                ? `Clearing old results saved ${(uncleared - run.totalTokens).toLocaleString("en")} tokens, ${Math.round((1 - run.totalTokens / uncleared) * 100)}% of the run.`
                : "Every step sends the whole conversation again, so the bars grow with each result. Try a tracker that always times out with a limit of 20."}
            </div>
          </section>
        </div>
      </div>

      <LabNotes
        real="The loop, the stop rules, the error handling and the token sums follow the code in the lesson, and run in this page."
        simplified="The model is a script, so the same settings always give the same run. A real model would often give up on a dead tracker sooner. This one never does, which shows why the limits must live in your code. Token sizes are round numbers."
      />
    </div>
  );
}
