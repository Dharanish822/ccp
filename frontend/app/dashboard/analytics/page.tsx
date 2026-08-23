"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { CandidateRecord, getCandidates } from "../../../lib/candidates";

const COLORS = ["#7c3aed", "#22d3ee", "#34d399", "#fbbf24"];

export default function AnalyticsPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [isChecking, setIsChecking] = useState(true);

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

  const stats = useMemo(() => {
    const total = candidates.length;
    const shortlisted = candidates.filter((candidate) => candidate.isSaved !== false || candidate.status === "Shortlisted").length;
    const avgFit = total
      ? Math.round(candidates.reduce((sum, candidate) => sum + Math.max(78, Math.min(98, 85 + candidate.experience * 2)), 0) / total)
      : 0;
    const avgExp = total
      ? Math.round(candidates.reduce((sum, candidate) => sum + candidate.experience, 0) / total)
      : 0;
    const interviews = Math.max(3, Math.round(shortlisted * 0.6));

    return { total, shortlisted, avgFit, avgExp, interviews };
  }, [candidates]);

  const weeklyPipeline = useMemo(
    () => [
      { name: "Mon", candidates: 10, fit: 80 },
      { name: "Tue", candidates: 15, fit: 82 },
      { name: "Wed", candidates: 12, fit: 84 },
      { name: "Thu", candidates: 18, fit: 88 },
      { name: "Fri", candidates: 22, fit: 91 },
      { name: "Sat", candidates: 19, fit: 89 },
    ],
    [candidates],
  );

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

  const stageMix = useMemo(() => {
    const rows = [
      { name: "Shortlisted", value: Math.max(1, stats.shortlisted) },
      { name: "Screening", value: Math.max(1, candidates.filter((candidate) => candidate.interviewStage === "Screening").length || 2) },
      { name: "Final round", value: Math.max(1, candidates.filter((candidate) => candidate.interviewStage === "Final round").length || 1) },
      { name: "Offer", value: Math.max(1, candidates.filter((candidate) => candidate.status === "Offer").length || 1) },
    ];
    return rows;
  }, [candidates, stats.shortlisted]);

  if (isChecking) {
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

        <div className="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total candidates", value: stats.total, accent: "cyan" },
            { label: "Shortlisted", value: stats.shortlisted, accent: "violet" },
            { label: "Avg fit score", value: `${stats.avgFit}%`, accent: "emerald" },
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
                <h2 className="mt-2 text-2xl font-semibold text-white">Weekly conversion trend</h2>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-emerald-300">
                +12.4%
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
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 16,
                    }}
                  />
                  <Area type="monotone" dataKey="fit" stroke="#7c3aed" fill="url(#fitGlow)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Candidate mix</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Interview stages</h2>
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
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Recruiter note</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Focus this week</h2>
            <div className="mt-6 space-y-4">
              {[
                "Prioritize Python-heavy ML applicants with deployment experience.",
                "Keep a balanced shortlist across product and platform engineering roles.",
                "Push final-round interviews for candidates with strong system design and stakeholder communication.",
              ].map((item) => (
                <div key={item} className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
                  {item}
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-[1.5rem] border border-violet-500/30 bg-violet-500/10 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-violet-200">Recommendation</p>
              <p className="mt-2 text-lg font-semibold text-white">Expand the shortlist for AI product and cloud engineering roles.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
