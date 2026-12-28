import { ChevronRight } from "lucide-react";
import Link from "next/link";

/** The pages above this one, then its own name. */
export function Breadcrumb({ above, here }: { above: { href: string; name: string }[]; here: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
      {above.map(({ href, name }) => (
        <span key={href} className="flex items-center gap-1.5">
          <Link href={href} className="hover:text-text">{name}</Link>
          <ChevronRight size={14} aria-hidden className="text-faint" />
        </span>
      ))}
      <span>{here}</span>
    </nav>
  );
}
