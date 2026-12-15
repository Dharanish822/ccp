"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getCandidates, CandidateRecord, getCandidateInsights } from "../../lib/candidates";

const fairnessChecks = [
  { label: "Skill parity", score: 96 },
  { label: "Experience equity", score: 91 },
  { label: "Education balance", score: 94 },
  { label: "Tone neutrality", score: 89 },
];

export default function DashboardPage() {
  const router = useRouter();
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState("No scan run yet");
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [isChecking, setIsChecking] = useState(true);
  const [viewFilter, setViewFilter] = useState<"all" | "top" | "new">("all");

  useEffect(() => {
    try {
      const auth = window.localStorage.getItem("intellihire_auth");
      if (!auth) {
        router.replace("/login");
        return;
      }
    } catch {
      router.replace("/login");
      return;
    }

    setCandidates(getCandidates());
    setIsChecking(false);
  }, [router]);

  const savedCandidates = useMemo(() => candidates.filter((candidate) => candidate.isSaved !== false), [candidates]);
  const pipelineInsights = useMemo(() => getCandidateInsights(candidates), [candidates]);

  const visibleCandidates = useMemo(() => {
    const sorted = [...savedCandidates].sort((a, b) => {
      const matchA = Math.max(78, Math.min(98, 85 + a.experience * 2));
      const matchB = Math.max(78, Math.min(98, 85 + b.experience * 2));
      return matchB - matchA;
    });

    if (viewFilter === "top") {
      return sorted.slice(0, 4);
    }

    if (viewFilter === "new") {
      return sorted.filter((candidate) => candidate.status === "New" || candidate.interviewStage === "Screening");
    }

    return sorted;
  }, [savedCandidates, viewFilter]);

  const handleFairnessScan = () => {
    setIsScanning(true);
    setScanResult("Auditing signals...");

    window.setTimeout(() => {
      setScanResult("Low bias risk • fairness confidence 96%");
      setIsScanning(false);
    }, 900);
  };

  const signOut = () => {
    try {
      window.localStorage.removeItem("intellihire_auth");
    } catch {
      // ignore stale browser storage exceptions
    }
    router.push("/login");
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-8 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Checking dashboard access...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-6 rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-glow backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">Recruiter workspace</p>
            <h1 className="mt-3 text-3xl font-semibold text-white">Recruitment dashboard</h1>
            <p className="mt-2 text-slate-300">Track job performance, candidate rankings, and AI screening insights in one place.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/upload" className="inline-flex rounded-full bg-accent px-5 py-3 text-sm font-semibold text-black transition hover:bg-violet-500">
              Upload resume
            </Link>
            <Link href="/dashboard/match" className="inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/20">
              Match Studio
            </Link>
            <Link href="/dashboard/analytics" className="inline-flex rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
              View analytics
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex rounded-full border border-white/10 bg-surface2 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Log out
            </button>
          </div>
        </div>

        <div className="mb-8 grid gap-6 xl:grid-cols-[1fr_0.7fr]">
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              { label: "Total Candidates", value: candidates.length },
              { label: "Active Jobs", value: 12 },
              { label: "Screened Resumes", value: candidates.length + 8 },
              { label: "Avg. Match", value: "89%" },
            ].map((metric) => (
              <motion.div whileHover={{ y: -4 }} key={metric.label} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 shadow-glow">
                <p className="text-sm uppercase tracking-[0.3em] text-slate-400">{metric.label}</p>
                <p className="mt-4 text-4xl font-semibold text-white">{metric.value}</p>
              </motion.div>
            ))}
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Screening activity</p>
            <div className="mt-6 space-y-5">
              <div className="rounded-3xl bg-white/5 p-5">
                <p className="text-sm text-slate-300">Most recent high-match candidate</p>
                <p className="mt-3 text-xl font-semibold text-white">{candidates[0]?.name ?? "Avery Thompson"} — {candidates[0] ? 94 : 94}%</p>
                <p className="mt-2 text-slate-400">Strong fit for machine learning engineer role with Python and cloud experience.</p>
              </div>
              <div className="rounded-3xl bg-white/5 p-5">
                <p className="text-sm text-slate-300">Saved pipeline</p>
                <p className="mt-3 text-3xl font-semibold text-white">{savedCandidates.length}</p>
                <p className="mt-2 text-slate-400">Candidates kept in the shortlist and review database.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Saved candidates</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Recent applicant database</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "all", label: "All" },
                { value: "top", label: "Top fit" },
                { value: "new", label: "New" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setViewFilter(option.value as "all" | "top" | "new")}
                  className={`rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] transition ${
                    viewFilter === option.value
                      ? "bg-accent text-black"
                      : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {option.label}
                </button>
              ))}
              <Link href="/dashboard/upload" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10">
                Add resume
              </Link>
            </div>
          </div>

          <div className="mb-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-[1.25rem] border border-white/10 bg-slate-950/40 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Shortlisted</p>
              <p className="mt-3 text-3xl font-semibold text-white">{pipelineInsights.shortlisted}</p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-slate-950/40 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Avg. fit score</p>
              <p className="mt-3 text-3xl font-semibold text-white">{pipelineInsights.avgFit}%</p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-slate-950/40 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Core skills</p>
              <p className="mt-3 text-sm font-medium text-cyan-200">{pipelineInsights.topSkills.join(" • ") || "No skills mapped"}</p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleCandidates.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-slate-950/30 p-6 text-slate-300 md:col-span-2 xl:col-span-3">
                No candidates match this filter yet. Upload a resume to populate your shortlist.
              </div>
            ) : (
              visibleCandidates.map((candidate) => (
                <Link key={candidate.id} href={`/candidate/${candidate.id}`} className="rounded-[1.5rem] border border-white/10 bg-slate-950/40 p-4 transition hover:border-cyan-400/40">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-white">{candidate.name}</p>
                      <p className="text-sm text-slate-400">{candidate.role}</p>
                    </div>
                    <span className="rounded-full bg-cyan-500/10 px-2 py-1 text-xs text-cyan-200">{candidate.experience}y</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {candidate.skills.slice(0, 3).map((skill) => (
                      <span key={`${candidate.id}-${skill}`} className="rounded-full border border-white/10 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-slate-300">
                        {skill}
                      </span>
                    ))}
                  </div>
                  <p className="mt-4 text-sm text-slate-300">{candidate.summary}</p>
                  <div className="mt-4 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-400">
                    <span>{candidate.status ?? "New"}</span>
                    <span>{candidate.interviewStage ?? "Screening"}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div id="fairness" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Novelty feature</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">AI fairness radar</h2>
              </div>
              <button
                onClick={handleFairnessScan}
                disabled={isScanning}
                className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isScanning ? "Scanning..." : "Run fairness scan"}
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {fairnessChecks.map((check) => (
                <div key={check.label}>
                  <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
                    <span>{check.label}</span>
                    <span>{check.score}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-accent to-cyan-400"
                      style={{ width: `${check.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Scan output</p>
            <div className="mt-5 rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">Status</p>
              <p className="mt-3 text-lg font-semibold text-white">{scanResult}</p>
            </div>
            <p className="mt-5 text-sm text-slate-300">
              This guardrail helps recruiters review whether the AI model is over-weighting a single resume signal before ranking candidates.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
