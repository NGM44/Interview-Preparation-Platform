"use client";

import { Check, FileText, LoaderCircle, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getPlan } from "@/content/plans";
import { prepareInterview, type NewInterview, type Step } from "@/lib/interviews";
import { countInterview, usePlan } from "@/lib/plan";
import { setName, useProfile } from "@/lib/profile";
import { useHydrated } from "@/lib/store";
import { Upgrade } from "../plan";
import { Bar } from "../ui";

export const EXPERIENCE = ["No experience yet", "1 to 3 years", "4 to 6 years", "7 years or more"];
const MAX_MB = 5;
/** How many questions, and about how many minutes they take. */
const LENGTHS = [[5, 10], [10, 20], [15, 30]];
export const field = "h-10 w-full rounded-lg border border-line bg-bg px-3 text-[15px] outline-none focus:border-accent";

/** Takes a job description, and shows how the interview for it is being prepared. */
export function NewInterviewForm({ experience }: { experience?: string }) {
  const router = useRouter();
  const [steps, setSteps] = useState<Step[]>([]);
  const work = useRef<AbortController | null>(null);
  const { plan, interviewsLeft } = usePlan();
  useEffect(() => () => work.current?.abort(), []);

  function start(details: NewInterview) {
    const controller = new AbortController();
    work.current = controller;
    setName(details.name);
    setSteps([{ stage: "reading" }]);
    void prepareInterview(
      details,
      (step) => {
        setSteps((all) => [...all, step]);
        if (step.stage !== "ready") return;
        countInterview();
        router.push(`/interview/${step.id}`);
      },
      controller.signal,
    );
  }

  function cancel() {
    work.current?.abort();
    setSteps([]);
  }

  const failed = steps.find((s) => s.stage === "failed");
  if (!interviewsLeft && (!steps.length || failed)) {
    const trial = plan.interviews.per === "ever";
    return (
      <Upgrade to={trial ? "premium" : "futurense"} title={trial ? "You have used your trial interview" : `You have used your ${plan.interviews.count} interviews this month`}>
        {trial
          ? `Premium has ${getPlan("premium").interviews.count} mock interviews a month, with up to ${getPlan("premium").questions} questions each and feedback on every answer.`
          : "You get more next month. With Futurense AI, there is no limit."}
      </Upgrade>
    );
  }
  return (
    <section aria-label="New interview" className="rounded-xl border border-line">
      {/* The form stays in the page while the work runs, so that nothing has to be filled in twice. */}
      <div hidden={steps.length > 0 && !failed}>
        <Form onSubmit={start} experience={experience} error={failed?.message} />
      </div>
      {steps.length > 0 && !failed && <Progress steps={steps} onCancel={cancel} />}
    </section>
  );
}

function Form({ onSubmit, experience, error }: { onSubmit: (details: NewInterview) => void; experience?: string; error?: string }) {
  const { plan, interviewsLeft } = usePlan();
  const { name } = useProfile();
  const hydrated = useHydrated();
  const [way, setWay] = useState<"upload" | "paste">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState("");

  function choose(chosen: File | undefined) {
    if (!chosen) return;
    const tooLarge = chosen.size > MAX_MB * 1024 * 1024;
    setProblem(tooLarge ? `This file is larger than ${MAX_MB} MB.` : "");
    setFile(tooLarge ? null : chosen);
  }

  function submit(form: FormData) {
    const text = String(form.get("text") ?? "").trim();
    if (way === "upload" ? !file : !text) return setProblem(way === "upload" ? "Choose a file first." : "Paste the job description first.");
    setProblem("");
    onSubmit({
      name: String(form.get("name")).trim(),
      experience: String(form.get("experience")),
      count: Number(form.get("count")),
      text: way === "paste" ? text : "",
      file: way === "upload" ? file : null,
    });
  }

  return (
    // Not `action`: that would clear the form after sending it.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
      className="p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Job description</h2>
        <div role="group" aria-label="How to add it" className="flex rounded-lg border border-line p-0.5 text-sm">
          {(["upload", "paste"] as const).map((w) => (
            <button key={w} type="button" aria-pressed={way === w} onClick={() => setWay(w)} className={`rounded-md px-3 py-1.5 font-medium ${way === w ? "bg-raised" : "text-muted hover:text-text"}`}>
              {w === "upload" ? "Upload a file" : "Paste the text"}
            </button>
          ))}
        </div>
      </div>

      {way === "upload" ? (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            choose(e.dataTransfer.files[0]);
          }}
          className={`mt-4 flex h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center focus-within:border-accent hover:border-accent ${dragging ? "border-accent bg-accent-soft" : "border-faint bg-surface"}`}
        >
          <input type="file" accept=".pdf,.docx,.txt,.md" onChange={(e) => choose(e.target.files?.[0])} className="sr-only" />
          {file ? <FileText size={24} aria-hidden className="text-accent" /> : <Upload size={24} aria-hidden className="text-accent" />}
          <span className="mt-3 max-w-full break-words font-medium">{file ? file.name : "Upload the job description"}</span>
          <span className="mt-1 text-sm text-muted">{file ? "Click to choose another file" : `Click or drop a file here. PDF, Word or text, up to ${MAX_MB} MB.`}</span>
        </label>
      ) : (
        <textarea name="text" aria-label="Job description" maxLength={20_000} placeholder="Paste the whole job description here" className="mt-4 block h-44 w-full resize-y rounded-xl border border-line bg-bg px-4 py-3 text-[15px] leading-relaxed outline-none focus:border-accent" />
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium">
          Your name
          {/* The key fills in the saved name once it can be read. */}
          <input key={`${hydrated}`} name="name" defaultValue={name} required pattern=".*\S.*" maxLength={60} autoComplete="name" className={`${field} mt-1.5 font-normal`} />
        </label>
        <label className="text-sm font-medium">
          Your experience
          <select key={experience} name="experience" defaultValue={experience ?? EXPERIENCE[1]} className={`${field} mt-1.5 font-normal`}>
            {EXPERIENCE.map((e) => <option key={e}>{e}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Questions
          <select key={plan.questions} name="count" defaultValue={Math.min(10, plan.questions)} className={`${field} mt-1.5 font-normal`}>
            {LENGTHS.map(([count, minutes]) => (
              <option key={count} value={count} disabled={count > plan.questions}>{count} ({count > plan.questions ? "Premium" : `${minutes} min`})</option>
            ))}
          </select>
        </label>
      </div>

      {(problem || error) && <p role="alert" className="mt-4 text-[15px] text-hard">{problem || error}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <button type="submit" className="h-11 w-full rounded-lg bg-accent px-5 font-medium text-on-accent hover:opacity-90 sm:w-auto">Prepare my interview</button>
        {hydrated && interviewsLeft !== Infinity && (
          <p className="text-[15px] text-muted">{plan.interviews.per === "ever" ? "Your plan has one trial interview." : `${interviewsLeft} of ${plan.interviews.count} left this month.`}</p>
        )}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-faint">Your details, the job description and your answers are saved on this computer, and sent to OpenAI to prepare and score the interview. New questions are looked up on the web and kept for other interviews, without your name.</p>
    </form>
  );
}

function Progress({ steps, onCancel }: { steps: Step[]; onCancel: () => void }) {
  const job = steps.find((s) => s.stage === "checking");
  const checks = steps.filter((s) => s.stage === "checked");
  const ready = steps.some((s) => s.stage === "ready");
  const count = (result: string) => checks.filter((c) => c.result === result).length;
  const outcome = [count("fixed") && `${count("fixed")} corrected`, count("dropped") && `${count("dropped")} left out`].filter(Boolean).join(", ");

  const rows = [
    { label: "Reading the job description", done: Boolean(job), detail: job && [job.role, job.company].filter(Boolean).join(", ") },
    { label: "Choosing the topics", done: Boolean(job), detail: job?.topics.join(", ") },
    { label: "Finding questions, and verifying each question and answer", done: ready, detail: job && `${job.library} we already had, ${job.web} new for this job` },
  ];
  return (
    <div className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Preparing your interview</h2>
      <p className="mt-1 text-[15px] text-muted">This takes about half a minute.</p>
      <ol className="mt-6 space-y-5" aria-live="polite">
        {rows.map((row, i) => {
          const active = !row.done && (i === 0 || rows[i - 1].done);
          return (
            <li key={row.label} className="flex gap-3">
              {row.done ? <Check size={19} aria-label="Done" className="mt-0.5 shrink-0 text-done" /> : <LoaderCircle size={19} aria-hidden className={`mt-0.5 shrink-0 ${active ? "text-accent motion-safe:animate-spin" : "text-faint"}`} />}
              <span className={active || row.done ? "" : "text-faint"}>
                <span className="block font-medium leading-snug">{row.label}</span>
                {row.detail && <span className="mt-1 block text-[15px] leading-relaxed text-muted">{row.detail}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {job && (
        <div className="mt-6">
          <Bar value={checks.length} total={job.total} label="Questions verified" />
          <p className="mt-2 text-sm tabular-nums text-muted">{checks.length} of {job.total} verified{outcome && `, ${outcome}`}</p>
        </div>
      )}
      <button type="button" onClick={onCancel} className="mt-6 h-10 rounded-lg border border-line px-4 text-[15px] font-medium hover:bg-raised">Cancel</button>
    </div>
  );
}
