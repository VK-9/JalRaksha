"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SimInfoBadge } from "@/components/SimInfoBadge";

interface OfficerLoginFormProps {
  demoPasscodeHint?: string;
}

export function OfficerLoginForm({ demoPasscodeHint }: OfficerLoginFormProps) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!passcode.trim()) {
      setError("Please enter the officer passcode.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Invalid passcode.");
        return;
      }

      router.push("/officer");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink">
      <header className="shrink-0 border-b border-ink/15 bg-canvas">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <div className="text-left">
            <h1 className="text-xl font-bold leading-tight text-ink">
              JalRaksha
            </h1>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Officer Console
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center rounded-lg border border-ink/40 bg-surface px-3.5 py-1 text-sm font-medium text-ink hover:bg-cream"
          >
            ← Citizen
          </Link>
        </div>
      </header>

      <main className="relative mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col justify-center overflow-hidden px-4 py-4">
        <div className="absolute top-3 right-4 z-30">
          <SimInfoBadge />
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-xl border-[1.5px] border-ink bg-surface"
        >
          <div className="border-b border-ink/20 bg-accent-yellow px-5 py-4">
            <h2 className="text-xl font-bold text-ink">Ward Officer Sign In</h2>
            <p className="mt-1 text-sm text-ink">
              Enter the ward passcode to view alerts and citizen reports.
            </p>
          </div>

          <div className="p-5">
            <label
              htmlFor="officer-passcode"
              className="block text-sm font-bold text-ink"
            >
              Passcode
            </label>

            <div className="relative mt-2">
              <input
                id="officer-passcode"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={
                  demoPasscodeHint
                    ? `Demo passcode: ${demoPasscodeHint}`
                    : "Enter ward officer passcode"
                }
                className="min-h-[48px] w-full rounded-xl border-[1.5px] border-ink bg-cream py-2 pr-12 pl-3.5 text-base text-ink placeholder:text-ink-muted/80 focus:bg-surface focus:outline-2 focus:outline-offset-1 focus:outline-ink"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide passcode" : "Show passcode"}
                className="absolute top-1/2 right-1.5 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink hover:bg-accent-yellow"
              >
                {showPassword ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl border-[1.5px] border-accent-crimson bg-[#fdf0ef] px-3.5 py-2 text-sm font-medium text-accent-crimson"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-4 min-h-[48px] w-full cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-4 py-3 text-base font-bold text-ink transition-colors hover:bg-[#e27628] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Verifying…" : "Open Officer Console"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
