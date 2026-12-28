"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { getPlan, needs, plans, type Feature, type PlanId } from "@/content/plans";
import { choosePlan, usePlan } from "@/lib/plan";

/** Switches between the plans, at the top right of every page. Narrow screens get a menu instead of three buttons. */
export function PlanSwitch() {
  const { plan, ready } = usePlan();
  return (
    <>
      <div role="group" aria-label="Plan" className="hidden shrink-0 rounded-lg border border-line p-0.5 text-[13px] lg:flex">
        {plans.map((p) => {
          const on = ready && p.id === plan.id;
          return (
            <button key={p.id} type="button" aria-pressed={on} onClick={() => choosePlan(p.id)} className={`whitespace-nowrap rounded-md px-3 py-1.5 font-medium transition-colors ${on ? "bg-accent text-on-accent" : "text-muted hover:text-text"}`}>
              {p.name}
            </button>
          );
        })}
      </div>
      <select aria-label="Plan" value={plan.id} onChange={(e) => choosePlan(e.target.value as PlanId)} className="h-9 shrink-0 rounded-lg border border-line bg-surface px-1.5 text-[13px] font-medium lg:hidden">
        {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </>
  );
}

/** Marks something that the plan doesn't include. Shows nothing when it does. */
export function PlanLock({ feature, className = "" }: { feature: Feature; className?: string }) {
  const { locked } = usePlan();
  if (!locked(feature)) return null;
  return (
    <span title={`Included in ${getPlan(needs[feature]).name}`} className={`shrink-0 text-faint ${className}`}>
      <Lock size={14} aria-hidden />
      <span className="sr-only">(included in {getPlan(needs[feature]).name})</span>
    </span>
  );
}

type UpgradeProps = { to: PlanId; title: string; children: React.ReactNode; className?: string };

/** Stands where something would be that needs a larger plan. */
export function Upgrade({ to, title, children, className = "" }: UpgradeProps) {
  const { name } = getPlan(to);
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      <p className="flex items-center gap-1.5 text-sm font-medium text-accent"><Lock size={14} aria-hidden /> Included in {name}</p>
      <h2 className="mt-2 text-balance text-lg font-semibold leading-snug">{title}</h2>
      <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-muted">{children}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={() => choosePlan(to)} className="h-10 whitespace-nowrap rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90">Switch to {name}</button>
        <Link href="/plans" className="text-[15px] font-medium text-accent hover:underline">Compare plans</Link>
      </div>
    </section>
  );
}

/** Shows its content on the plans that include the feature, and what it is on the others. */
export function PlanGate({ feature, title, text, className, children }: { feature: Feature; title: string; text: string; className?: string; children: React.ReactNode }) {
  const { ready, locked } = usePlan();
  if (!ready) return null; // otherwise the content would show for a moment
  if (locked(feature)) return <Upgrade to={needs[feature]} title={title} className={className}>{text}</Upgrade>;
  return children;
}
