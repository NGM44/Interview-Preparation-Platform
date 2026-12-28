"use client";

import { useState } from "react";
import { messageOf, postJson } from "@/lib/server";
import { field } from "./interview/new-interview";

/** The page they wanted to open. An address of another site is ignored. */
function nextPage() {
  const next = new URL(new URLSearchParams(window.location.search).get("next") ?? "/", window.location.origin);
  return next.origin === window.location.origin ? next.href : "/";
}

export function LoginForm() {
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");

  async function signIn(form: FormData) {
    setWorking(true);
    setProblem("");
    try {
      await postJson("/login", { email: form.get("email"), password: form.get("password") });
      window.location.replace(nextPage());
    } catch (cause) {
      setProblem(messageOf(cause));
      setWorking(false);
    }
  }

  return (
    <form
      method="post" // keeps the password out of the address if it is sent before the page is ready
      onSubmit={(e) => {
        e.preventDefault();
        void signIn(new FormData(e.currentTarget));
      }}
      className="mt-6 space-y-4"
    >
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" required autoFocus autoComplete="username" maxLength={254} className={`${field} mt-1.5 font-normal`} />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input name="password" type="password" required autoComplete="current-password" maxLength={200} className={`${field} mt-1.5 font-normal`} />
      </label>
      {problem && <p role="alert" className="text-[15px] text-hard">{problem}</p>}
      <button type="submit" disabled={working} className="h-10 w-full rounded-lg bg-accent px-4 text-[15px] font-medium text-on-accent hover:opacity-90 disabled:opacity-60">
        {working ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
