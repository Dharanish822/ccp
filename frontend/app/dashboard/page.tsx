"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { listCandidates, CandidateRecord, compareByFit, getCandidateInsights } from "../../lib/candidates";
import FairnessScanner from "../../components/FairnessScanner";
import { useRequireAuth } from "../../lib/auth";

export default function DashboardPage() {
  const { user, signOut } = useRequireAuth();
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [viewFilter, setViewFilter] = useState<"all" | "top" | "new">("all");

  useEffect(() => {
    if (!user) return;
    listCandidates()
      .then(setCandidates)
      .catch((error) => setLoadError(error instanceof Error ? error.message : "Could not load candidates."))
      .finally(() => setIsLoading(false));
  }, [user]);

  const savedCandidates = useMemo(() => candidates.filter((candidate) => candidate.isSaved !== false), [candidates]);
  const pipelineInsights = useMemo(() => getCandidateInsights(candidates), [candidates]);
  const topScored = useMemo(() => [...candidates].filter((candidate) => candidate.match).sort(compareByFit)[0], [candidates]);

  const visibleCandidates = useMemo(() => {
    const sorted = [...savedCandidates].sort(compareByFit);

    if (viewFilter === "top") {
      // Only candidates with a real fit score can be "top fit".
      return sorted.filter((candidate) => candidate.match).slice(0, 4);
    }

    if (viewFilter === "new") {
      return sorted.filter((candidate) => candidate.status === "New" || candidate.interviewStage === "Screening");
    }

    return sorted;
  }, [savedCandidates, viewFilter]);

  if (!user) {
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
            <p className="mt-3 text-sm text-slate-400">
              Signed in as <span className="text-white">{user.full_name || user.email}</span> · {user.organization_name} · {user.role}
            </p>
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
              { label: "Shortlisted", value: pipelineInsights.shortlisted },
              { label: "Scored vs a job", value: pipelineInsights.scoredCount },
              { label: "Avg. Fit Score", value: pipelineInsights.avgFit ?? "—" },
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
                <p className="text-sm text-slate-300">Highest-scoring candidate</p>
                {topScored?.match ? (
                  <>
                    <Link href={`/candidate/${topScored.id}`} className="mt-3 block text-xl font-semibold text-white hover:text-cyan-200">
                      {topScored.name} — {topScored.match.score}
                    </Link>
                    <p className="mt-2 text-slate-400">
                      {topScored.match.recommendation} for {topScored.match.jobTitle}
                      {topScored.match.matched.length > 0 && `, matching ${topScored.match.matched.slice(0, 3).join(", ")}`}.
                    </p>
                  </>
                ) : (
                  <p className="mt-3 text-slate-400">No candidates scored yet. Open a profile and score it against a job.</p>
                )}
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
              <p className="mt-3 text-3xl font-semibold text-white">{pipelineInsights.avgFit ?? "—"}</p>
              <p className="mt-1 text-xs text-slate-500">
                {pipelineInsights.scoredCount ? `across ${pipelineInsights.scoredCount} scored` : "nothing scored yet"}
              </p>
            </div>
            <div className="rounded-[1.25rem] border border-white/10 bg-slate-950/40 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Core skills</p>
              <p className="mt-3 text-sm font-medium text-cyan-200">{pipelineInsights.topSkills.join(" • ") || "No skills mapped"}</p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {loadError ? (
              <div className="rounded-[1.5rem] border border-rose-500/30 bg-rose-500/10 p-6 text-rose-200 md:col-span-2 xl:col-span-3">{loadError}</div>
            ) : isLoading ? (
              <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/30 p-6 text-slate-400 md:col-span-2 xl:col-span-3">Loading candidates...</div>
            ) : visibleCandidates.length === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-slate-950/30 p-6 text-slate-300 md:col-span-2 xl:col-span-3">
                {viewFilter === "top"
                  ? "No candidates have a fit score yet. Open a profile and score it against a job."
                  : "No candidates match this filter yet. Upload a resume to populate your shortlist."}
              </div>
            ) : (
              visibleCandidates.map((candidate) => (
                <Link key={candidate.id} href={`/candidate/${candidate.id}`} className="rounded-[1.5rem] border border-white/10 bg-slate-950/40 p-4 transition hover:border-cyan-400/40">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold text-white">{candidate.name}</p>
                      <p className="text-sm text-slate-400">{candidate.role}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-cyan-500/10 px-2 py-1 text-xs text-cyan-200" title="Fit score">
                        {candidate.match ? candidate.match.score : "Not scored"}
                      </span>
                    </div>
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

        <div id="fairness">
          <FairnessScanner />
        </div>
      </div>
    </main>
  );
}
