"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useRequireAuth } from "../../../lib/auth";
import { CandidateRecord, getCandidateInsights, listCandidates } from "../../../lib/candidates";

const COLORS = ["#7c3aed", "#22d3ee", "#34d399", "#fbbf24", "#f472b6"];
const STATUSES = ["New", "Shortlisted", "Interview", "Rejected"];

export default function AnalyticsPage() {
  const { user } = useRequireAuth();
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!user) return;
    listCandidates()
      .then(setCandidates)
      .catch((error) => setLoadError(error instanceof Error ? error.message : "Could not load candidates."));
  }, [user]);

  const stats = useMemo(() => {
    const total = candidates.length;
    const insights = getCandidateInsights(candidates);
    const interviews = candidates.filter((candidate) => candidate.status === "Interview").length;
    return { total, shortlisted: insights.shortlisted, avgFit: insights.avgFit, scoredCount: insights.scoredCount, interviews };
  }, [candidates]);

  // Candidates added per day over the last 7 days, from their real createdAt dates.
  const weeklyPipeline = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - (6 - index));
      return day;
    });
    return days.map((day) => {
      const next = new Date(day);
      next.setDate(day.getDate() + 1);
      const added = candidates.filter((candidate) => {
        const created = new Date(candidate.createdAt);
        return created >= day && created < next;
      }).length;
      return { name: day.toLocaleDateString(undefined, { weekday: "short" }), candidates: added };
    });
  }, [candidates]);
  const addedThisWeek = weeklyPipeline.reduce((sum, day) => sum + day.candidates, 0);

  const skillMix = useMemo(() => {
    const skillCounts = candidates.reduce<Record<string, number>>((acc, candidate) => {
      candidate.skills.forEach((skill) => {
        acc[skill] = (acc[skill] ?? 0) + 1;
      });
      return acc;
    }, {});

    return Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));
  }, [candidates]);

  // Real status counts. Stages with nobody in them are left out rather than padded.
  const stageMix = useMemo(
    () =>
      STATUSES.map((name) => ({ name, value: candidates.filter((candidate) => (candidate.status ?? "New") === name).length })).filter(
        (row) => row.value > 0,
      ),
    [candidates],
  );

  // Data-driven focus points instead of canned advice.
  const focus = useMemo(() => {
    const items: string[] = [];
    const scored = candidates.filter((candidate) => candidate.match);
    const unscored = candidates.length - scored.length;
    if (unscored > 0) {
      items.push(`${unscored} of ${candidates.length} candidates have no fit score yet. Score them against a job from their profile.`);
    }
    const gaps = scored.reduce<Record<string, number>>((acc, candidate) => {
      candidate.match?.missing.forEach((skill) => {
        acc[skill] = (acc[skill] ?? 0) + 1;
      });
      return acc;
    }, {});
    const topGap = Object.entries(gaps).sort((a, b) => b[1] - a[1])[0];
    if (topGap) {
      items.push(`Most common skill gap: ${topGap[0]}, missing for ${topGap[1]} of ${scored.length} scored candidates.`);
    }
    const waiting = candidates.filter((candidate) => candidate.status === "Shortlisted").length;
    if (waiting > 0) {
      items.push(`${waiting} shortlisted candidate${waiting === 1 ? " is" : "s are"} waiting for an interview decision.`);
    }
    if (skillMix[0]) {
      items.push(`Most common skill in the pipeline: ${skillMix[0].name} (${skillMix[0].value} of ${candidates.length} candidates).`);
    }
    return items;
  }, [candidates, skillMix]);

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-8 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Checking recruiter access...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">Recruiter analytics</p>
            <h1 className="mt-3 text-3xl font-semibold text-white">Hiring performance overview</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard" className="inline-flex rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10">
              Back to dashboard
            </Link>
            <Link href="/dashboard/upload" className="inline-flex rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-500">
              Upload candidate
            </Link>
          </div>
        </div>

        {loadError && (
          <div className="mb-8 rounded-[1.5rem] border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">{loadError}</div>
        )}

        <div className="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total candidates", value: stats.total, accent: "cyan" },
            { label: "Shortlisted", value: stats.shortlisted, accent: "violet" },
            { label: "Avg fit score", value: stats.avgFit ?? "—", accent: "emerald" },
            { label: "Interviews", value: stats.interviews, accent: "amber" },
          ].map((card) => (
            <div key={card.label} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5 shadow-glow">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{card.label}</p>
              <p className="mt-4 text-3xl font-semibold text-white">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="mb-8 grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Pipeline momentum</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">Candidates added, last 7 days</h2>
              </div>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200">
                {addedThisWeek} this week
              </span>
            </div>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyPipeline}>
                  <defs>
                    <linearGradient id="fitGlow" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 16,
                    }}
                  />
                  <Area type="monotone" dataKey="candidates" stroke="#7c3aed" fill="url(#fitGlow)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Candidate mix</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Candidate status</h2>
            <div className="mt-6 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stageMix} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3}>
                    {stageMix.map((entry, index) => (
                      <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 16,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-2">
              {stageMix.map((stage, index) => (
                <div key={stage.name} className="flex items-center justify-between text-sm text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    {stage.name}
                  </div>
                  <span>{stage.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Skill demand</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Most common strengths</h2>
            <div className="mt-6 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillMix} layout="vertical" margin={{ left: 12, right: 20 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
                  <XAxis type="number" stroke="#94a3b8" />
                  <YAxis dataKey="name" type="category" width={90} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 16,
                    }}
                  />
                  <Bar dataKey="value" radius={[0, 10, 10, 0]} fill="#22d3ee" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">From your data</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Focus this week</h2>
            <div className="mt-6 space-y-4">
              {focus.length === 0 ? (
                <div className="rounded-[1.25rem] border border-dashed border-white/10 p-4 text-sm text-slate-400">
                  Nothing to flag yet. Upload and score candidates to see focus points.
                </div>
              ) : (
                focus.map((item) => (
                  <div key={item} className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
                    {item}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
