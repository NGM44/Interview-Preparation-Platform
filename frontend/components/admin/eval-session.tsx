"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteSession, faults, judgeAgain, kinds, lengthOf, useSession, whenOf, type Fault, type Opinion, type Session } from "@/lib/evals";
import type { Mark } from "@/lib/voice-client";

const MARKS: Record<Mark, { name: string; tone: string }> = {
  full: { name: "Said", tone: "text-done" },
  partly: { name: "Partly", tone: "text-warn" },
  missing: { name: "Missing", tone: "text-muted" },
};

/** One voice session: what the judge found, then the whole conversation with its remarks. */
export function EvalSession({ id }: { id: string }) {
  const router = useRouter();
  const { data: session, error, loading, reload } = useSession(id);
  const [problem, setProblem] = useState("");

  if (error) return <p role="alert" className="text-hard">{error}</p>;
  if (loading) return <p className="text-muted">Loading…</p>;
  if (!session) return <p className="text-muted">This session isn’t here any more. <Link href="/admin/evals" className="text-accent hover:underline">See all sessions</Link></p>;

  const attempt = (action: () => Promise<unknown>) => action().catch((cause) => setProblem(cause instanceof Error ? cause.message : String(cause)));
  const again = () => attempt(async () => { await judgeAgain(id); await reload(); });
  const remove = () => {
    if (window.confirm("Delete this session? Scores and answers of a mock interview are kept.")) void attempt(async () => { await deleteSession(id); router.push("/admin/evals"); });
  };

  return (
    <>
      <h1 className="text-balance text-3xl font-semibold tracking-tight">{session.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{[kinds[session.kind], session.name, whenOf(session), lengthOf(session)].filter(Boolean).join(", ")}</p>
      <Findings session={session} />
      <h2 className="mt-12 text-xl font-semibold tracking-tight">The conversation</h2>
      <ol className="mt-4 divide-y divide-line border-y border-line">
        {session.turns.map((_, n) => <Reply key={n} session={session} n={n} />)}
      </ol>
      {problem && <p role="alert" className="mt-8 text-hard">{problem}</p>}
      <p className="mt-10 flex gap-6 text-sm font-medium text-muted">
        {session.state !== "checking" && <button type="button" onClick={again} className="underline underline-offset-4 hover:text-text">Judge it again</button>}
        <button type="button" onClick={remove} className="underline underline-offset-4 hover:text-text">Delete this session</button>
      </p>
    </>
  );
}

function Findings({ session }: { session: Session }) {
  const { state, failed, answers } = session;
  if (state === "checking") return <p role="status" className="mt-8 rounded-xl border border-line bg-surface p-5 text-muted">The judge is checking this session. This takes about a minute.</p>;
  if (state === "failed") return <p role="alert" className="mt-8 rounded-xl border border-line bg-surface p-5"><span className="font-medium text-hard">The judge could not check this session.</span> <span className="break-words text-muted">{failed}</span></p>;
  const different = answers.filter((a) => a.opinion !== "same");
  const clean = !session.faults.length && !different.length;
  return (
    <section aria-label="What the judge found" className="mt-8 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-semibold">{clean ? "The judge found nothing wrong" : "What the judge found"}</h2>
      {answers.length > 0 && <p className="mt-1 text-[15px] text-muted">It agrees with {answers.length - different.length} of {answers.length} scores.</p>}
      {!clean && (
        <ul className="mt-4 space-y-3 text-[15px] leading-relaxed">
          {session.faults.map((f, i) => <li key={`fault-${i}`}><Jump turn={f.turn}>{faults[f.fault] ?? f.fault}</Jump>. {f.explanation}</li>)}
          {different.map((a) => <li key={`score-${a.turn}`}><Jump turn={a.turn}>Mate gave {a.mate}, the judge {a.score}</Jump>. {a.reason}</li>)}
        </ul>
      )}
    </section>
  );
}

const Jump = ({ turn, children }: { turn: number; children: React.ReactNode }) => <a href={`#reply-${turn + 1}`} className="font-medium text-accent hover:underline">{children}</a>;

function Reply({ session, n }: { session: Session; n: number }) {
  const turn = session.turns[n];
  const answer = session.answers.find((a) => a.turn === n);
  const heard = turn.unheard && turn.reply.trimEnd().endsWith(turn.unheard) ? turn.reply.trimEnd().slice(0, -turn.unheard.length) : turn.reply;
  return (
    <li id={`reply-${n + 1}`} className="scroll-mt-20 space-y-3 py-5 leading-relaxed">
      {turn.heard && <p><Who>Person</Who>{turn.heard}</p>}
      <p>
        <Who>Mate</Who>{heard.trim() || (turn.unheard ? "" : <span className="text-faint">Says nothing, and waits.</span>)}
        {turn.unheard && <span className="text-faint"> {turn.unheard} (Not heard: they interrupted or left.)</span>}
      </p>
      {turn.wait !== null && <p className="text-[13px] text-faint">Replied after {turn.wait} seconds</p>}
      {turn.errors.map((error) => <p key={error} className="break-words text-sm text-hard">{error}</p>)}
      {session.faults.filter((f) => f.turn === n).map((f, i) => <FaultNote key={i} fault={f} />)}
      {answer && <Marks session={session} n={n} answer={answer} />}
    </li>
  );
}

const Who = ({ children }: { children: string }) => <span className="mb-0.5 block text-[13px] font-medium text-muted">{children}</span>;

function FaultNote({ fault }: { fault: Fault }) {
  return (
    <div className="rounded-lg bg-warn-soft px-4 py-3 text-[15px]">
      <p className="flex items-center gap-2 font-medium"><TriangleAlert size={16} aria-hidden className="shrink-0 text-warn" /> {faults[fault.fault] ?? fault.fault}{fault.serious && ", serious"}</p>
      {fault.quote && <p className="mt-1">“{fault.quote}”</p>}
      <p className="mt-1 text-muted">{fault.explanation}</p>
    </div>
  );
}

/** Mate's marks and the judge's, side by side. */
function Marks({ session, n, answer }: { session: Session; n: number; answer: Opinion }) {
  const { question, marks } = session.turns[n].understood!;
  const points = session.questions.find((q) => q.id === question)?.points ?? [];
  const verdict = { same: "They agree.", generous: "Mate was too generous.", strict: "Mate was too strict." }[answer.opinion];
  return (
    <details className="rounded-lg border border-line text-[15px]">
      <summary className="cursor-pointer px-4 py-2.5 hover:bg-surface">
        Mate gave <b className="font-semibold tabular-nums">{answer.mate}</b>, the judge <b className="font-semibold tabular-nums">{answer.score}</b>. <span className={answer.opinion === "same" ? "text-done" : "text-warn"}>{verdict}</span>
        {answer.decisive && <span className="text-muted"> That matters, because the line is {session.line}.</span>}
      </summary>
      <div className="border-t border-line px-4 py-3">
        <p>{answer.reason} {answer.wrong && <span className="text-hard">{answer.wrong}</span>}</p>
        <table className="mt-3 w-full text-left text-sm">
          <thead className="text-[13px] text-muted">
            <tr><th scope="col" className="pb-1.5 font-normal">Key point</th><th scope="col" className="w-16 pb-1.5 pl-3 font-normal">Mate</th><th scope="col" className="w-16 pb-1.5 pl-3 font-normal">Judge</th></tr>
          </thead>
          <tbody>
            {points.map((point, i) => (
              <tr key={point} className="border-t border-line align-top">
                <td className="py-2">{point}{answer.quotes[i] && <span className="mt-0.5 block text-muted">“{answer.quotes[i]}”</span>}</td>
                <Cell mark={marks?.[i] ?? "missing"} />
                <Cell mark={answer.marks[i]} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const Cell = ({ mark }: { mark: Mark }) => <td className={`py-2 pl-3 ${MARKS[mark].tone}`}>{MARKS[mark].name}</td>;
