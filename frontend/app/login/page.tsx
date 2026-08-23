"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("recruiter@intellihire.ai");
  const [password, setPassword] = useState("demo-password");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    try {
      const auth = window.localStorage.getItem("intellihire_auth");
      if (auth) {
        router.replace("/dashboard");
        return;
      }
    } catch {
      // ignore stale or blocked storage state
    }

    setIsChecking(false);
  }, [router]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    if (!email.includes("@") || password.length < 6) {
      setError("Use a valid work email and a password with at least 6 characters.");
      return;
    }

    setError("");
    window.localStorage.setItem("intellihire_auth", JSON.stringify({ email, role: "Recruiter", loggedInAt: new Date().toISOString() }));
    setSubmitted(true);

    window.setTimeout(() => {
      router.push("/dashboard");
    }, 700);
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Checking session...</div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10">
      <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-glow backdrop-blur-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent2 text-xl font-bold text-black">
            AI
          </div>
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Secure access</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Welcome back</h1>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm text-slate-300" htmlFor="email">
              Work email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none ring-0 transition focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none ring-0 transition focus:border-cyan-400"
            />
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</div>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-accent px-4 py-3 text-sm font-semibold text-black transition hover:bg-violet-500"
          >
            Sign in to dashboard
          </button>
        </form>

        {submitted && (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            Demo login successful. Redirecting to the recruiter dashboard...
          </div>
        )}

        <div className="mt-6 text-center text-sm text-slate-400">
          Need a demo account? <Link href="/" className="text-cyan-300 hover:text-cyan-200">Back home</Link>
        </div>
      </div>
    </main>
  );
}
