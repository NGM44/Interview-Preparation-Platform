"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** A window over the page, open while it has children. */
export function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = Boolean(children);

  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(34rem,calc(100vw-1.5rem))] max-w-none rounded-xl border border-line bg-bg p-0 text-text shadow-2xl"
    >
      {children}
    </dialog>
  );
}

export function DialogHeader({ title, detail, onClose }: { title: string; detail: string; onClose: () => void }) {
  return (
    <header className="flex items-start gap-4 border-b border-line px-5 py-4 sm:px-6">
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{detail}</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-raised hover:text-text"><X size={19} /></button>
    </header>
  );
}
