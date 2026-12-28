/**
 * The agent loop from the lesson, run with a scripted model so every setting
 * gives the same result each time. The loop, limits and token sums are real.
 */
export type LoopSettings = {
  carrier: "works" | "once" | "always";
  onError: "return" | "hide" | "crash";
  maxSteps: number;
  stopRepeats: boolean;
  clearOld: boolean;
  resultTokens: number;
};

export type LoopStep = { inputTokens: number; model: string; results: { text: string; error?: boolean }[] };
export type LoopRun = {
  steps: LoopStep[];
  totalTokens: number;
  outcome: { kind: "good" | "partial" | "bad"; title: string; text: string };
};

const START_TOKENS = 620; // instructions, tool definitions and the question
const REPLY_TOKENS = 60;
const CLEARED_TOKENS = 10; // "[result removed]"
const REPEAT_LIMIT = 3;

export function runLoop(s: LoopSettings): LoopRun {
  const steps: LoopStep[] = [];
  let orderKnown = false;
  let second: "unknown" | "failed" | "hidden" | "known" = "unknown";
  let attempts = 0;
  let resultsSeen = 0; // tool results from earlier steps
  let resultsLast = 0; // tool results from the previous step

  const finish = (kind: LoopRun["outcome"]["kind"], title: string, text: string): LoopRun => ({
    steps,
    totalTokens: steps.reduce((sum, step) => sum + step.inputTokens, 0),
    outcome: { kind, title, text },
  });

  for (let n = 1; n <= s.maxSteps; n++) {
    const kept = s.clearOld ? resultsSeen * CLEARED_TOKENS + resultsLast * s.resultTokens : (resultsSeen + resultsLast) * s.resultTokens;
    const step: LoopStep = { inputTokens: START_TOKENS + (n - 1) * REPLY_TOKENS + kept, model: "", results: [] };
    steps.push(step);

    if (second === "known") {
      step.model = "One parcel arrived on Monday. The second is out for delivery today.";
      return finish("good", "Finished with the right answer", `The model stopped asking for tools after ${n} steps, so the loop ended.`);
    }
    if (second === "hidden") {
      step.model = "One parcel arrived on Monday. The second has not been shipped yet.";
      return finish("bad", "Finished with a wrong answer", "The tool failed and nobody told the model. It saw an empty result and guessed. This looks exactly like success from outside.");
    }

    if (!orderKnown) {
      step.model = "get_order(8841)";
      step.results.push({ text: "Shipped in two parcels, P-1 and P-2" });
      orderKnown = true;
    } else {
      const first = second === "unknown";
      step.model = first ? "track(P-1) and track(P-2)" : "track(P-2)";
      if (first) step.results.push({ text: "P-1 delivered on Monday" });
      attempts++;
      const fails = s.carrier === "always" || (s.carrier === "once" && attempts === 1);
      if (!fails) {
        step.results.push({ text: "P-2 out for delivery" });
        second = "known";
      } else if (s.onError === "crash") {
        step.results.push({ text: "Exception: carrier timeout", error: true });
        return finish("bad", "The program crashed", "One slow carrier ended the whole run. The model never got the chance to try again, and the first parcel's status is lost too.");
      } else if (s.onError === "hide") {
        step.results.push({ text: "(empty)", error: true });
        second = "hidden";
      } else {
        step.results.push({ text: "Error: carrier timeout, try again", error: true });
        second = "failed";
        if (s.stopRepeats && attempts >= REPEAT_LIMIT) {
          return finish("partial", "Stopped: no progress", "The same call failed three times in a row, so the loop ended early and reported what it knows: the first parcel arrived on Monday, and the second could not be checked.");
        }
      }
    }
    resultsSeen += resultsLast;
    resultsLast = step.results.length;
  }
  return finish(
    orderKnown && second !== "unknown" ? "partial" : "bad",
    `Stopped at the limit of ${s.maxSteps} ${s.maxSteps === 1 ? "step" : "steps"}`,
    second === "failed" ? "The carrier never answered and the model kept trying. Only the step limit ended it." : "The limit was too low for this task. The model still had work to do.",
  );
}
