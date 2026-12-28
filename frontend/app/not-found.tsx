import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-3 text-muted">The lesson may have been renamed. Pick one from the menu, or go back to the start.</p>
      <Link href="/" className="mt-6 inline-flex h-10 items-center rounded-lg bg-accent px-4 font-medium text-on-accent">Go to home</Link>
    </div>
  );
}
