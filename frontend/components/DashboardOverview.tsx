"use client";

import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const metrics = [
  { label: "Total Candidates", value: 143 },
  { label: "Active Jobs", value: 16 },
  { label: "Screened Resumes", value: 387 },
  { label: "Avg. Match", value: 88 },
];

const chartData = [
  { name: "AI Match", value: 87 },
  { name: "Skill Fit", value: 92 },
  { name: "Experience", value: 84 },
  { name: "Education", value: 95 },
];

export default function DashboardOverview() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_0.85fr]">
      <div className="space-y-6 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
        <h2 className="text-xl font-semibold text-white">Why teams trust IntelliHire</h2>
        <p className="text-slate-300">Powerful analytics and candidate intelligence across talent pipelines, matched to your job requirements with explainable detail.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-3xl border border-white/10 bg-surface p-5">
              <p className="text-sm uppercase tracking-[0.3em] text-slate-500">{metric.label}</p>
              <p className="mt-4 text-3xl font-semibold text-white">{metric.value}%</p>
            </div>
          ))}
        </div>
      </div>
      <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Screening performance</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">Match score distribution</h3>
          </div>
        </div>
        <div className="mt-8 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7c3aed" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" tick={{ fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip wrapperStyle={{ background: "#0f1530", border: "1px solid rgba(148,163,184,0.15)" }} />
              <Bar dataKey="value" radius={[16, 16, 0, 0]} fill="url(#barGradient)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  );
}
