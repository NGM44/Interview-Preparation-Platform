"use client";

import { Lock, LockOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getTopic } from "@/content/curriculum";
import { experts, sampleExperts, type Expert } from "@/content/experts";
import { livePoints } from "@/content/plans";
import type { Badge } from "@/lib/badges";
import { usePoints } from "@/lib/points";
import { Medal } from "../badges";
import { Dialog, DialogHeader } from "../dialog";
import { Bar } from "../ui";
import { Coin } from "../wallet";
import { PeopleRow, PersonCard, primary, secondary } from "./people";

type CardProps = { expert: Expert; open: boolean; available: boolean; onPick: () => void };

function ExpertCard({ expert, open, available, onPick }: CardProps) {
  const { name, role, years, industry, domains } = expert;
  const topic = getTopic(expert.topic)!;
  return (
    <PersonCard name={name} about={`${role}, ${years} years`} facts={[["Expert in", topic.name], ["Industry", industry], ["Good at", domains.join(", ")]]}>
      <p className={`flex items-center gap-1.5 text-xs ${available && open ? "text-done" : "text-muted"}`}>
        {!available ? "Can’t be booked right now" : open ? <><LockOpen size={13} aria-hidden /> Open for you</> : <><Lock size={13} aria-hidden /> Complete the {topic.name} topic first</>}
      </p>
      <button type="button" disabled={!available} onClick={onPick} aria-label={`Book a mock interview with ${name}`} className={open ? primary : secondary}>
        {!open && <Lock size={14} aria-hidden />} Book mock interview
      </button>
    </PersonCard>
  );
}

/** The two ways to open an interview: completing the expert's topic, or points. */
function Unlock({ expert, badge, onBuy, onClose }: { expert: Expert; badge: Badge; onBuy: () => void; onClose: () => void }) {
  const points = usePoints();
  const short = livePoints - points;
  const part = "flex items-start gap-4 px-5 py-5 sm:px-6";
  return (
    <>
      <DialogHeader title="This mock interview is locked" detail={`With ${expert.name}`} onClose={onClose} />
      <p className="px-5 pt-5 leading-relaxed sm:px-6">Complete the {badge.name} topic first to unlock it, or buy it with your points.</p>
      <div className="divide-y divide-line">
        <section className={part}>
          <Medal badge={badge} size={60} />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">Complete the {badge.name} topic</h3>
            <p className="mt-0.5 text-[15px] text-muted">You have done {badge.value} of {badge.goal} lessons. Finish them to earn the {badge.name} badge, which opens every {badge.name} expert.</p>
            <Bar value={badge.value} total={badge.goal} label={`${badge.name} lessons completed`} className="mt-3" />
            <Link href={badge.href} className={`${primary} mt-4 hover:opacity-90`}>Go to the lessons</Link>
          </div>
        </section>
        <section className={part}>
          <span className="grid w-15 shrink-0 place-items-center pt-1"><Coin size={44} /></span>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">Buy it for {livePoints} points</h3>
            <p className="mt-0.5 text-[15px] text-muted">
              {short > 0 ? <>You have {points}, so you need {short} more. Answer the questions in the <Link href="/rag" className="font-medium text-accent hover:underline">RAG videos</Link> to earn points.</> : `You have ${points}. They pay for one interview, and are taken when the invite is sent.`}
            </p>
            <button type="button" disabled={short > 0} onClick={onBuy} className={`${secondary} mt-4`}>Use {livePoints} points</button>
          </div>
        </section>
      </div>
    </>
  );
}

type Props = {
  badgeOf: (expert: Expert) => Badge;
  isOpen: (expert: Expert) => boolean;
  canBook: (expert: Expert) => boolean;
  onPick: (expert: Expert) => void;
};

/** Who can interview the learner, in a row that scrolls sideways. Picking somebody who is still locked shows how to open the interview. */
export function Experts({ badgeOf, isOpen, canBook, onPick }: Props) {
  const [locked, setLocked] = useState<Expert | null>(null);
  return (
    <>
      <PeopleRow id="experts" title="Live Mock Interview with experts" level="h1" who="experts" sample={sampleExperts}>
        {experts.map((expert) => {
          const open = isOpen(expert);
          return <ExpertCard key={expert.id} expert={expert} open={open} available={canBook(expert)} onPick={() => (open ? onPick(expert) : setLocked(expert))} />;
        })}
      </PeopleRow>
      <Dialog label="This mock interview is locked" onClose={() => setLocked(null)}>
        {locked && (
          <Unlock
            expert={locked}
            badge={badgeOf(locked)}
            onBuy={() => {
              onPick(locked);
              setLocked(null);
            }}
            onClose={() => setLocked(null)}
          />
        )}
      </Dialog>
    </>
  );
}
