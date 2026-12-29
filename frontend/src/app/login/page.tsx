"use client";

import { Store } from "lucide-react";
import { FormEvent, useState } from "react";
import { Field, fieldClass, FormError } from "@/components/modal";

export default function LoginPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: String(form.get("username") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });
      const body = (await response.json()) as { message?: string };
      if (!response.ok) {
        setError(body.message ?? "Username or password is incorrect");
        setPending(false);
        return;
      }
      window.location.href = "/";
    } catch {
      setError("Could not reach the shop. Try again.");
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[#f6f1e7] px-4 text-[#1c1917]">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl border border-[#eadfce] bg-[#fffdf8] p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#c4531a] text-white">
            <Store size={22} />
          </span>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c4531a]">Murakaza Neza</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sign in to the shop</h1>
          <p className="mt-1 text-sm text-[#57534e]">The dashboard stays closed until you sign in.</p>
        </div>
        <div className="grid gap-4">
          <Field label="Username">
            <input name="username" autoComplete="username" required className={fieldClass} />
          </Field>
          <Field label="Password">
            <input name="password" type="password" autoComplete="current-password" required className={fieldClass} />
          </Field>
          <FormError message={error} />
          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl bg-[#c4531a] text-base font-semibold text-white hover:bg-[#a34312] disabled:cursor-not-allowed disabled:bg-[#a8a29e]"
          >
            {pending ? "Signing in..." : "Sign in"}
          </button>
        </div>
      </form>
    </div>
  );
}
