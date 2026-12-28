import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-sm">
        <svg viewBox="0 0 136 37" className="h-9 w-auto" role="img" aria-label="Futurense">
          <use href="/logo.svg#logo" />
        </svg>
        <h1 className="mt-7 text-2xl font-semibold tracking-tight">Sign in</h1>
        <LoginForm />
      </div>
    </div>
  );
}
