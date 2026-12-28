"use client";

import { Check, Minus } from "lucide-react";
import { Fragment } from "react";
import { comparison, includes, plans, type Plan } from "@/content/plans";
import { choosePlan, clearUsage, usePlan } from "@/lib/plan";

function PlanCard({ plan, before, current }: { plan: Plan; before?: Plan; current: boolean }) {
  return (
    <li className={`flex flex-col rounded-xl border p-5 sm:p-6 ${current ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}>
      <h2 className="text-xl font-semibold tracking-tight">{plan.name}</h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{plan.summary}</p>
      {before && <p className="mt-5 text-[15px] font-medium">Everything in {before.name}, and:</p>}
      <ul className={`mb-6 space-y-2.5 text-[15px] leading-snug ${before ? "mt-3" : "mt-5"}`}>
        {plan.adds.map((text) => <li key={text} className="flex gap-2.5"><Check size={17} aria-hidden className="mt-px shrink-0 text-done" /> {text}</li>)}
      </ul>
      <button
        type="button"
        disabled={current}
        onClick={() => choosePlan(plan.id)}
        className={`mt-auto h-11 rounded-lg px-4 font-medium ${current ? "cursor-default border border-accent text-accent" : "bg-accent text-on-accent hover:opacity-90"}`}
      >
        {current ? "Your plan" : `Switch to ${plan.name}`}
      </button>
    </li>
  );
}

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === "string") return value;
  return value ? <Check size={18} aria-label="Included" className="mx-auto text-done" /> : <Minus size={18} aria-label="Not included" className="mx-auto text-faint" />;
}

function Usage() {
  const { plan, secondsLeft, interviewsLeft } = usePlan();
  const minutes = Math.ceil(secondsLeft / 60);
  const left = [
    minutes === Infinity ? "no time limit with Mate" : `${minutes} of ${plan.talkMinutes} minutes with Mate left this month`,
    interviewsLeft === Infinity ? "unlimited mock interviews" : `${interviewsLeft} of ${plan.interviews.count} mock ${plan.interviews.count === 1 ? "interview" : "interviews"} left${plan.interviews.per === "month" ? " this month" : ""}`,
  ];
  return (
    <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[15px] text-muted">
      <span>On {plan.name}, you have {left.join(" and ")}.</span>
      <button type="button" onClick={clearUsage} className="font-medium text-accent hover:underline">Reset what I used</button>
    </p>
  );
}

export function PlansPage() {
  const { plan, ready } = usePlan();
  const isCurrent = (p: Plan) => ready && p.id === plan.id;
  return (
    <>
      <p className="mt-2 text-warn">Preview: you can switch freely, and nothing is charged.</p>
      <ul className="mt-9 grid gap-4 md:grid-cols-3">
        {plans.map((p, i) => <PlanCard key={p.id} plan={p} before={plans[i - 1]} current={isCurrent(p)} />)}
      </ul>
      {ready && <Usage />}

      <h2 className="mt-12 text-xl font-semibold tracking-tight">Compare plans</h2>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-160 table-fixed text-[15px]">
          <thead>
            <tr className="border-b border-line">
              <td className="w-2/5" />
              {plans.map((p) => (
                <th key={p.id} scope="col" className={`px-3 py-3.5 font-semibold ${isCurrent(p) ? "bg-accent-soft text-accent" : ""}`}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comparison.map((group) => (
              <Fragment key={group.title}>
                <tr className="border-b border-line bg-surface">
                  <th scope="colgroup" colSpan={plans.length + 1} className="px-5 py-2.5 text-left text-sm font-medium text-muted">{group.title}</th>
                </tr>
                {group.rows.map(({ name, feature, value }) => (
                  <tr key={name} className="border-b border-line last:border-b-0">
                    <th scope="row" className="px-5 py-3 text-left font-normal leading-snug">{name}</th>
                    {plans.map((p) => (
                      <td key={p.id} className={`px-3 py-3 text-center tabular-nums leading-snug ${isCurrent(p) ? "bg-accent-soft" : ""}`}>
                        <Cell value={feature ? includes(p, feature) : (value?.(p) ?? false)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
