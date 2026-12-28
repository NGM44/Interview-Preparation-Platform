import { ArrowDown, ArrowRight, Check, Info, Lightbulb, TriangleAlert, X } from "lucide-react";
import { Fragment } from "react";

const callouts = {
  note: { icon: Info, box: "bg-accent-soft", tint: "text-accent" },
  tip: { icon: Lightbulb, box: "bg-done-soft", tint: "text-done" },
  trap: { icon: TriangleAlert, box: "bg-warn-soft", tint: "text-warn" },
};

export function Callout({ type = "note", title, children }: { type?: keyof typeof callouts; title: string; children: React.ReactNode }) {
  const { icon: Icon, box, tint } = callouts[type];
  return (
    <aside className={`my-7 flex gap-3.5 rounded-xl px-5 py-4 text-base leading-relaxed ${box}`}>
      <Icon size={19} className={`mt-1 shrink-0 ${tint}`} aria-hidden />
      <div className="min-w-0 [&_p+p]:mt-2">
        <p className="font-semibold">{title}</p>
        <div className="mt-1">{children}</div>
      </div>
    </aside>
  );
}

type Lane = { name: string; steps: [title: string, note: string][] };

/** Left-to-right pipeline diagram. Stacks vertically on small screens. */
export function Flow({ lanes, caption }: { lanes: Lane[]; caption: string }) {
  return (
    <figure className="my-8 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="space-y-6">
        {lanes.map((lane) => (
          <div key={lane.name}>
            <p className="mb-2.5 text-sm font-medium leading-none text-muted">{lane.name}</p>
            <div className="flex flex-col items-stretch gap-1.5 sm:flex-row">
              {lane.steps.map(([title, note], i) => (
                <Fragment key={title}>
                  {i > 0 && (
                    <span className="self-center text-faint" aria-hidden>
                      <ArrowRight size={15} className="max-sm:hidden" />
                      <ArrowDown size={15} className="sm:hidden" />
                    </span>
                  )}
                  <div className="flex-1 basis-0 rounded-lg border border-line bg-bg px-3 py-2.5 leading-snug">
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-1 text-[13px] text-muted">{note}</p>
                  </div>
                </Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-4 text-sm leading-snug text-faint">{caption}</figcaption>
    </figure>
  );
}

/** Labelled rows. Used for STAR answers and agent traces. */
export function Breakdown({ title, rows }: { title: string; rows: [label: string, text: string][] }) {
  return (
    <figure className="my-8 overflow-hidden rounded-xl border border-line bg-surface">
      <figcaption className="px-5 py-3.5 text-[15px] font-semibold leading-snug">{title}</figcaption>
      <dl className="text-base leading-relaxed">
        {rows.map(([label, text], i) => (
          <div key={i} className="border-t border-line px-5 py-3.5 sm:flex sm:gap-5">
            <dt className="w-28 shrink-0 text-[15px] font-medium text-accent">{label}</dt>
            <dd className="min-w-0 text-[15px]">{text}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

export function Versus({ weak, strong, why }: { weak: string; strong: string; why: string }) {
  return (
    <figure className="my-8 overflow-hidden rounded-xl border border-line text-[15px] leading-relaxed">
      <div className="flex gap-3.5 px-5 py-4">
        <X size={18} className="mt-1 shrink-0 text-hard" aria-hidden />
        <p><span className="font-semibold">Weak.</span> “{weak}”</p>
      </div>
      <div className="flex gap-3.5 border-t border-line bg-done-soft px-5 py-4">
        <Check size={18} className="mt-1 shrink-0 text-done" aria-hidden />
        <p><span className="font-semibold">Strong.</span> “{strong}”</p>
      </div>
      <figcaption className="border-t border-line bg-surface px-5 py-3.5 text-muted">{why}</figcaption>
    </figure>
  );
}
