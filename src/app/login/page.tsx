"use client";

import { Suspense, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { vendorLogin, type LoginState } from "./actions";
import { vendorLoginSchema } from "@/lib/validations/auth";

function LoginForm() {
  const search = useSearchParams();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, pending] = useActionState<LoginState, FormData>(vendorLogin, {});
  const lastError = useRef<string | undefined>(undefined);
  const year = useMemo(() => new Date().getFullYear(), []);

  const blocked = search.get("blocked") === "1";
  const inactive = search.get("inactive") === "1";

  useEffect(() => {
    if (state.error && state.error !== lastError.current) {
      lastError.current = state.error;
      toast(state.error, "error");
    }
  }, [state.error, toast]);

  const inputBase =
    "peer h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-sm text-foreground " +
    "placeholder:text-muted-foreground transition-colors outline-none " +
    "focus:border-primary focus:ring-4 focus:ring-ring/30 " +
    "disabled:cursor-not-allowed disabled:opacity-60";

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = vendorLoginSchema.safeParse({
      email: String(fd.get("email") || ""),
      password: String(fd.get("password") || ""),
    });
    if (!parsed.success) {
      e.preventDefault();
      toast(parsed.error.issues[0]?.message || "Invalid input.", "error");
    }
    // if valid, let the form action proceed naturally
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-2">
      <section className="pioneer-hero home-flush hidden flex-col justify-between p-10 lg:flex xl:p-14">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
            Pioneer Chatbot
          </div>
          <div className="max-w-lg space-y-4">
            <h1 className="text-4xl font-semibold tracking-tight text-white">Vendor Dashboard</h1>
            <p className="text-base leading-relaxed text-white/80">
              Sign in to manage your chatbot appearance, training documents, and embed code.
            </p>
          </div>
        </div>
        <p className="text-sm text-white/60">© {year} Pioneer</p>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Sign in</h2>
            <p className="text-sm text-muted-foreground">Use the vendor credentials provided by your admin.</p>
          </div>

          {blocked && (
            <div className="rounded-lg border border-red-500 bg-white px-3 py-2 text-sm text-red-600 dark:bg-black dark:text-red-400">
              Your account has been blocked. Please contact the administrator.
            </div>
          )}
          {inactive && (
            <div className="rounded-lg border border-red-500 bg-white px-3 py-2 text-sm text-red-600 dark:bg-black dark:text-red-400">
              Your account is deactivated. Please contact the administrator.
            </div>
          )}

          <form action={formAction} onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-foreground">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  className={inputBase}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-foreground">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  className={`${inputBase} pr-10`}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-60"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
              {pending ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
