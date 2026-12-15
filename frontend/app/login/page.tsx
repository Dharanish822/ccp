"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchCurrentUser, signIn, signUp } from "../../lib/auth";

const inputClass =
  "w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none ring-0 transition placeholder:text-slate-500 focus:border-cyan-400";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Already signed in with a valid token: skip the form.
    fetchCurrentUser()
      .catch(() => null)
      .then((user) => {
        if (user) router.replace("/dashboard");
        else setIsChecking(false);
      });
  }, [router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      if (mode === "signup") {
        await signUp({ email, password, fullName, organizationName });
      } else {
        await signIn(email, password);
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Is the API running?");
      setIsSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(mode === "signin" ? "signup" : "signin");
    setError("");
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Checking session...</div>
      </main>
    );
  }

  const isSignUp = mode === "signup";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10">
      <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-glow backdrop-blur-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent2 text-xl font-bold text-black">
            AI
          </div>
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Secure access</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">{isSignUp ? "Create your account" : "Welcome back"}</h1>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {isSignUp && (
            <div>
              <label className="mb-2 block text-sm text-slate-300" htmlFor="full-name">
                Full name <span className="text-slate-500">(optional)</span>
              </label>
              <input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className={inputClass} />
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm text-slate-300" htmlFor="email">
              Work email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300" htmlFor="password">
              Password {isSignUp && <span className="text-slate-500">(at least 8 characters)</span>}
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              required
              className={inputClass}
            />
          </div>

          {isSignUp && (
            <div>
              <label className="mb-2 block text-sm text-slate-300" htmlFor="organization">
                Organization name <span className="text-slate-500">(optional)</span>
              </label>
              <input
                id="organization"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                autoComplete="organization"
                placeholder="A new workspace is created for you"
                className={inputClass}
              />
            </div>
          )}

          {error && <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-accent px-4 py-3 text-sm font-semibold text-black transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (isSignUp ? "Creating account..." : "Signing in...") : isSignUp ? "Create account" : "Sign in to dashboard"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-slate-400">
          {isSignUp ? "Already have an account?" : "New to IntelliHire?"}{" "}
          <button type="button" onClick={switchMode} className="text-cyan-300 hover:text-cyan-200">
            {isSignUp ? "Sign in" : "Create an account"}
          </button>
          <span className="mx-2 text-slate-600">·</span>
          <Link href="/" className="text-cyan-300 hover:text-cyan-200">
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
