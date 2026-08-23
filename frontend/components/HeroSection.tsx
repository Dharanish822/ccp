"use client";

import { motion } from "framer-motion";
import { useState } from "react";

function HeroChart() {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-[2rem] bg-[#070b1c] p-4">
      <svg viewBox="0 0 420 260" className="h-full w-full max-w-[420px] overflow-visible">
        <defs>
          <linearGradient id="hero-fill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#5eead4" />
          </linearGradient>
        </defs>
        <g transform="translate(25,10)">
          <path d="M30 180 L110 150 L180 120 L250 96 L330 68 L370 40 L370 190 L30 190 Z" fill="url(#hero-fill)" opacity="0.25" />
          <path d="M30 180 L110 150 L180 120 L250 96 L330 68 L370 40" fill="none" stroke="url(#hero-fill)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="370" cy="40" r="8" fill="#8b5cf6" />
          {[30, 110, 180, 250, 330, 370].map((x, index) => (
            <g key={x}>
              <line x1={x} y1="190" x2={x} y2="198" stroke="#cbd5e1" strokeOpacity="0.7" />
              <text x={x} y="214" textAnchor="middle" fontSize="10" fill="#cbd5e1" opacity={index === 5 ? 1 : 0.75}>
                {index + 1}
              </text>
            </g>
          ))}
          {[40, 80, 120, 160, 190].map((y) => (
            <line key={y} x1="30" x2="370" y1={y} y2={y} stroke="#cbd5e1" strokeOpacity="0.15" />
          ))}
        </g>
      </svg>
    </div>
  );
}

export default function HeroSection() {
  const [reviewState, setReviewState] = useState(0);
  const [fairnessState, setFairnessState] = useState(0);

  const fairnessChecks = [
    { label: "Skill parity", score: 96 },
    { label: "Experience equity", score: 91 },
    { label: "Education balance", score: 94 },
    { label: "Tone neutrality", score: 89 },
  ];

  const fairnessStatus = [
    "Low bias risk • fairness confidence 96%",
    "Strong equity signal • fairness confidence 97%",
    "Balanced ranking signal • fairness confidence 95%",
  ];

  const reviewMessages = [
    "Strongly Recommended — candidate demonstrates high alignment with your technical requirements and cultural fit signals.",
    "High confidence match — resume aligns well with core technical skills and hiring priorities.",
    "Top-tier candidate — strong communication, depth in execution, and role-specific capability signal.",
  ];

  const currentMessage = reviewMessages[reviewState % reviewMessages.length];
  const currentFairnessStatus = fairnessStatus[fairnessState % fairnessStatus.length];

  return (
    <div className="space-y-10">
      <section id="fairness" className="grid gap-6 lg:grid-cols-[1.25fr_0.85fr] lg:items-stretch">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur-xl">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Novelty feature</p>
          <h3 className="mt-3 text-4xl font-semibold text-white">AI fairness radar</h3>

          <div className="mt-6 space-y-5">
            {fairnessChecks.map((check) => (
              <div key={check.label}>
                <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
                  <span>{check.label}</span>
                  <span>{check.score}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                    style={{ width: `${check.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFairnessState((current) => current + 1)}
            className="mt-7 rounded-full bg-gradient-to-r from-violet-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:scale-[1.02] hover:from-violet-400 hover:to-violet-500"
          >
            {fairnessState === 0 ? "Run fairness scan" : "Refresh scan"}
          </button>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Scan output</p>
          <div className="mt-6 rounded-[1.5rem] border border-emerald-500/30 bg-emerald-500/10 p-5">
            <p className="text-xs uppercase tracking-[0.28em] text-emerald-300">Status</p>
            <p className="mt-4 text-2xl font-semibold text-white">{currentFairnessStatus}</p>
          </div>

          <p className="mt-5 text-base leading-7 text-slate-300">
            This guardrail helps recruiters review whether the AI model is overweighting a single resume signal before ranking candidates.
          </p>
        </div>
      </section>

      <div id="ai-screening" className="grid gap-10 lg:grid-cols-[1.3fr_1fr] xl:gap-14">
        <div className="space-y-8">
          <div id="features" className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.36em] text-cyan-300">Enterprise AI Screening</p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight text-white md:text-5xl">Intelligent Resume Screening</h2>
            <p className="mt-6 max-w-xl text-slate-300">Automate candidate evaluation with resume parsing, semantic matching, and explainable AI recommendations for enterprise recruitment teams.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/dashboard" className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-black transition hover:bg-violet-500">Launch Platform</a>
              <a href="#analytics" className="rounded-full border border-white/10 px-6 py-3 text-sm text-slate-200 transition hover:border-white/20">Explore Analytics</a>
            </div>
          </div>

          <div id="security" className="grid gap-4 sm:grid-cols-2">
            {[
              { label: "Fast AI parsing", value: "PDF/DOCX/TXT" },
              { label: "Skill gap analysis", value: "Actionable insights" },
              { label: "Explainability", value: "Human-reviewed" },
              { label: "Role-based security", value: "Enterprise-ready" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-3xl border border-white/10 bg-white/5 p-5 text-sm text-slate-300">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{stat.label}</p>
                <p className="mt-3 text-lg font-semibold text-white">{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        <motion.div id="analytics" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-surface2 p-6 shadow-glow">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent to-cyan-400 opacity-80" />
          <div className="flex h-full flex-col gap-5">
            <div className="flex items-center justify-between text-slate-300">
              <div>
                <p className="text-xs uppercase tracking-[0.35em]">Candidate match</p>
                <p className="mt-2 text-2xl font-semibold text-white">87% overall</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewState((current) => current + 1)}
                className="rounded-3xl border border-cyan-400/30 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.3em] text-cyan-200 transition hover:border-cyan-300/50 hover:bg-white/10"
              >
                {reviewState === 0 ? "Live review" : "Refresh"}
              </button>
            </div>
            <div className="h-[360px] rounded-[2rem] bg-[#070b1c] p-4 shadow-inner">
              <HeroChart />
            </div>
            <div id="pricing" className="rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">AI recommendation</p>
              <p className="mt-3 text-base text-white">{currentMessage}</p>
            </div>
          </div>
        </motion.div>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { title: "Resume parsing", text: "Normalize PDF, DOCX, and plain-text resumes into structured candidate profiles with role-aware tags." },
          { title: "Candidate ranking", text: "Compare shortlisted applicants against job requirements with explainable scoring and key skill match signals." },
          { title: "Workflow automation", text: "Route top talent, manage interviews, and collaborate with recruiting teams without leaving the dashboard." },
        ].map((feature) => (
          <div key={feature.title} className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5 shadow-glow">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-300">Feature</p>
            <h3 className="mt-3 text-xl font-semibold text-white">{feature.title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-300">{feature.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
