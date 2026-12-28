import { ArrowRight, FlaskConical } from "lucide-react";
import Link from "next/link";
import { getLab, labHref, type Lab, type LabSlug } from "@/content/labs";
import { LabOpener } from "./lesson-lab";

/** Card used in lessons: <LabLink slug="chunking" /> */
export function LabLink({ slug }: { slug: LabSlug }) {
  const lab = getLab(slug)!;
  return (
    <LabOpener
      lab={lab}
      whenOpen={<p className="my-7 flex items-center gap-2.5 text-[15px] text-muted max-lg:hidden"><FlaskConical size={17} aria-hidden className="shrink-0 text-accent" /> The {lab.title} is open on the right.</p>}
      className="group my-7 flex items-center gap-4 rounded-xl border border-accent bg-accent-soft px-5 py-4"
    >
      <FlaskConical size={24} aria-hidden className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Open the {lab.title}</span>
        <span className="mt-0.5 block text-[15px] leading-relaxed text-muted">{lab.summary}</span>
      </span>
      <ArrowRight size={20} aria-hidden className="shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
    </LabOpener>
  );
}

export function LabCards({ items }: { items: Lab[] }) {
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((lab) => (
        <li key={lab.slug} className="relative rounded-xl border border-line bg-surface p-5 hover:border-faint">
          <FlaskConical size={21} aria-hidden className="text-accent" />
          <h3 className="mt-3 font-semibold"><Link href={labHref(lab)} className="after:absolute after:inset-0">{lab.title}</Link></h3>
          <p className="mt-1 text-[15px] leading-relaxed text-muted">{lab.summary}</p>
        </li>
      ))}
    </ul>
  );
}
