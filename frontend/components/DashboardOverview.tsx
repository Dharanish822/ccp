"use client";

import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// What the product actually does: no invented usage numbers on a public page.
const metrics = [
  { label: "Resume formats", value: "PDF · DOCX · TXT" },
  { label: "Score factors", value: "6, weighted" },
  { label: "Bias categories checked", value: "5" },
  { label: "Signals hidden in blind review", value: "Name, contact, age, gender" },
];

// Mirrors WEIGHTS in backend/app/services/scoring.py. Keep the two in sync.
const chartData = [
  { name: "Skills", value: 35 },
  { name: "Context", value: 25 },
  { name: "Experience", value: 15 },
  { name: "Education", value: 10 },
  { name: "Projects", value: 10 },
  { name: "Certs", value: 5 },
];

export default function DashboardOverview() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_0.85fr]">
      <div className="space-y-6 rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
        <h2 className="text-xl font-semibold text-white">How IntelliHire scores</h2>
        <p className="text-slate-300">
          Every fit score is a weighted sum of six factors, with the resume evidence behind each matched skill. Recruiters make the
          final call.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-3xl border border-white/10 bg-surface p-5">
              <p className="text-sm uppercase tracking-[0.3em] text-slate-500">{metric.label}</p>
              <p className="mt-4 text-2xl font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </div>
      </div>
      <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Explainable scoring</p>
            <h3 className="mt-2 text-2xl font-semibold text-white">How the fit score is weighted (%)</h3>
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
              <Tooltip
                formatter={(value) => [`${value}%`, "Weight"]}
                contentStyle={{ background: "#0f1530", border: "1px solid rgba(148,163,184,0.15)", borderRadius: 12 }}
              />
              <Bar dataKey="value" radius={[16, 16, 0, 0]} fill="url(#barGradient)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-3 text-xs text-slate-500">Projects and certifications currently use fixed values until those parsers exist.</p>
      </motion.div>
    </div>
  );
}
