"use client";

import { CircleCheck, CircleDashed, CircleMinus, PhoneCall, PhoneOff } from "lucide-react";
import { useEffect, useState } from "react";
import { type CallRecord, type EndedBy, isOver, type Question } from "@/lib/calls/types";

class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

/** Calls this app's own API. Throws an error with a message fit to show. */
async function api<T>(path: string, body?: unknown): Promise<T> {
  const request = body === undefined ? undefined : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
  const res = await fetch(path, request).catch(() => {
    throw new ApiError(0, "The app isn't responding. Is it still running?");
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.error ?? `Something went wrong (HTTP ${res.status}). The terminal has the details.`);
  return json;
}

/** Rings the phone. Returns the call's id once Twilio has accepted it. */
export const startCall = async (phone: string, prompt: string) => (await api<{ id: string }>("/api/calls", { phone, prompt })).id;

/** One call, refreshed every second until it is over. */
function useCall(id: string) {
  const [call, setCall] = useState<CallRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let left = false;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const now = await api<CallRecord>(`/api/calls/${id}`);
        if (left) return;
        setCall(now);
        setError(null);
        if (isOver(now.status)) return;
      } catch (e) {
        if (left) return;
        setError((e as Error).message);
        if (e instanceof ApiError && [403, 404].includes(e.status)) return; // asking again won't help
      }
      timer = setTimeout(load, 1000);
    }
    load();
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [id]);

  return { call, error };
}

const RUNNING: Record<string, string> = { queued: "Calling…", ringing: "Ringing…", "in-progress": "On the call" };

/** Why a call ended, for one that got no answers... */
const NOTHING: Record<EndedBy, string> = {
  done: "No clear answers",
  limit: "No clear answers",
  goodbye: "They ended the call",
  not_now: "Asked to call later",
  refused: "Didn't want to talk",
  voicemail: "Voicemail",
  silence: "No response",
  hangup: "They hung up",
  app: "You hung up",
  model_failed: "The agent failed",
  busy: "Line busy",
  no_answer: "No answer",
  failed: "Call failed",
  canceled: "Canceled",
};
/** ...and for one that got only some. */
const STOPPED: Partial<Record<EndedBy, string>> = {
  limit: "A Twilio trial call can only take 9 replies, so the agent had to stop there.",
  goodbye: "They ended the call before the last question.",
  not_now: "They had to go, and asked to be called later.",
  refused: "They didn't want to go on.",
  silence: "They went quiet, so the agent said goodbye.",
  hangup: "They hung up before the last question.",
  app: "You hung up before the last question.",
  model_failed: "The agent lost its connection to the model.",
  failed: "The app was stopped, or the line dropped.",
};

function result(call: CallRecord) {
  if (!isOver(call.status)) return { label: call.endedBy ? "Ending the call…" : (RUNNING[call.status] ?? "Calling…"), tone: "text-accent", Icon: PhoneCall };
  const wanted = call.questions.filter((q) => q.result !== "skipped");
  const got = wanted.filter((q) => q.result === "answered").length;
  if (got && got === wanted.length) return { label: "All answered", tone: "text-done", Icon: CircleCheck };
  const endedBy = call.endedBy ?? "failed";
  if (got) return { label: `${got} of ${wanted.length} answered`, tone: "text-warn", Icon: CircleMinus, note: STOPPED[endedBy] };
  return { label: NOTHING[endedBy], tone: "text-muted", Icon: CircleDashed };
}

function ResultLabel({ call }: { call: CallRecord }) {
  const { label, tone, Icon } = result(call);
  return <span className={`inline-flex items-center gap-1.5 font-medium ${tone}`}><Icon size={14} aria-hidden /> {label}</span>;
}

const duration = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

function Answer({ q, live }: { q: Question; live: boolean }) {
  if (q.result === "answered") {
    return (
      <>
        <p className="mt-0.5 text-[15px]">{q.answer}</p>
        <p className="mt-0.5 text-[13px] text-muted">“{q.quote}”</p>
      </>
    );
  }
  let text = live ? "Not asked yet" : "Not asked";
  if (q.result === "skipped") text = `Skipped: only asked if ${q.onlyIf}`;
  else if (q.result === "unclear") text = "No clear answer";
  else if (q.asked) text = live ? "Asking now…" : "No answer";
  return <p className={`mt-0.5 text-[15px] ${q.asked && live && !q.result ? "text-accent" : "text-muted"}`}>{text}</p>;
}

/** The answers first, then the conversation behind them. */
function CallBody({ call }: { call: CallRecord }) {
  const { note } = result(call);
  const live = !isOver(call.status) && !call.endedBy;
  // How the model read each reply stays in the saved file.
  const said = call.events.flatMap((e) => (e.kind === "heard" || e.kind === "note" ? [] : [e]));
  return (
    <div className="space-y-5">
      {note && <p className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-[15px]">{note}</p>}
      <section>
        <h3 className="text-sm font-medium">Answers</h3>
        <ol className="mt-2 divide-y divide-line rounded-lg border border-line">
          {call.questions.map((q) => (
            <li key={q.id} className="px-3.5 py-2.5">
              <p className="text-[13px] text-muted">{q.text}</p>
              <Answer q={q} live={live} />
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3 className="text-sm font-medium">Conversation</h3>
        <ol className="mt-2 space-y-1.5 text-[15px] leading-relaxed">
          {said.map((e, i) => (
            <li key={i} className="grid grid-cols-[2.5rem_3.25rem_minmax(0,1fr)] items-baseline">
              <span className="text-[13px] tabular-nums text-faint">{clock(e.t)}</span>
              {e.kind === "status" ? (
                <span className="col-span-2 text-[13px] text-muted">{e.text}</span>
              ) : (
                <>
                  <span className="text-[13px] text-muted">{e.kind === "agent" ? "Agent" : "Them"}</span>
                  <span>{e.text}</span>
                </>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function HangUp({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function hangUp() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/calls/${id}/hangup`, {});
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && <p role="alert" className="text-sm text-hard">{error}</p>}
      <button type="button" disabled={busy} onClick={hangUp} className="flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border border-line bg-bg px-3.5 text-[15px] font-medium text-hard hover:bg-hard-soft disabled:cursor-default disabled:opacity-60">
        <PhoneOff size={15} aria-hidden /> {busy ? "Hanging up…" : "Hang up"}
      </button>
    </div>
  );
}

/** The call as it happens, in the reminder window. */
export function LiveCall({ id }: { id: string }) {
  const { call, error } = useCall(id);
  return (
    <div>
      {error && <p role="alert" className="mb-4 text-[15px] text-hard">{error}</p>}
      {call && (
        <>
          <div className="mb-5 flex min-h-9 flex-wrap items-center justify-between gap-3">
            <p role="status" className="text-[15px]">
              <ResultLabel call={call} />
              <span className="ml-3 text-muted">{call.to}{call.durationS !== null && `, ${duration(call.durationS)}`}</span>
            </p>
            {!isOver(call.status) && !call.endedBy && <HangUp id={id} />}
          </div>
          <CallBody call={call} />
        </>
      )}
    </div>
  );
}

/** How a past call went, under a learner's reminders. */
export function CallResult({ id }: { id: string }) {
  const { call, error } = useCall(id);
  if (!call) return error && <p className="mt-0.5 text-[13px] text-muted">{error}</p>;
  return (
    <details className="mt-1 text-[13px]">
      <summary className="w-fit"><ResultLabel call={call} /></summary>
      <div className="mb-2 mt-3"><CallBody call={call} /></div>
    </details>
  );
}
