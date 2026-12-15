"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { matchResume, MatchResult } from "../../../lib/match";

const card = "rounded-[1.5rem] border border-white/10 bg-white/5 p-6 backdrop-blur-xl";
const input =
  "block w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none";

const BREAKDOWN_LABELS: Record<string, string> = {
  skill: "Skills",
  semantic: "Context match",
  experience: "Experience",
  education: "Education",
  project: "Projects",
  certification: "Certifications",
};

const RISK_STYLE: Record<string, string> = {
  low: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  high: "border-rose-500/30 bg-rose-500/10 text-rose-200",
  unknown: "border-white/10 bg-white/5 text-slate-300",
};

function scoreTone(score: number) {
  if (score >= 75) return "text-emerald-300";
  if (score >= 60) return "text-cyan-300";
  if (score >= 45) return "text-amber-300";
  return "text-rose-300";
}

export default function MatchStudioPage() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [preferredSkills, setPreferredSkills] = useState("");
  const [minimumYears, setMinimumYears] = useState(0);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [blind, setBlind] = useState(true);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !jobDescription.trim()) {
      setError("Add a resume and a job description first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      setResult(await matchResume({ file, jobDescription, requiredSkills, preferredSkills, minimumYears }));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Match failed. Is the API running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Job Match Studio</p>
            <h1 className="mt-2 text-3xl font-semibold">Explainable, bias-aware matching</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              Score a resume against a job, see the evidence behind every match, find which skills would move the score,
              and review the candidate blind. Nothing is stored.
            </p>
          </div>
          <Link href="/dashboard" className="text-sm text-cyan-300 hover:text-cyan-200">
            ← Back to dashboard
          </Link>
        </header>

        <form onSubmit={submit} className={`${card} grid gap-4 md:grid-cols-2`}>
          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm text-slate-300">Job description</span>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={6}
              placeholder="Paste the job posting. Skills are pulled from it automatically if you leave the skills fields blank."
              className={input}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Resume (PDF, DOCX, TXT · max 5 MB)</span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className={`${input} file:mr-4 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-1.5 file:font-semibold file:text-black`}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Minimum years of experience</span>
            <input type="number" min={0} max={50} value={minimumYears} onChange={(e) => setMinimumYears(Number(e.target.value) || 0)} className={input} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Required skills (optional, comma-separated)</span>
            <input value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} placeholder="Python, FastAPI, Kafka" className={input} />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Nice-to-have skills (optional)</span>
            <input value={preferredSkills} onChange={(e) => setPreferredSkills(e.target.value)} placeholder="Terraform, GraphQL" className={input} />
          </label>
          <div className="flex items-center gap-4 md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-black transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Analyzing…" : "Analyze match"}
            </button>
            {error && <p className="text-sm text-rose-300">{error}</p>}
          </div>
        </form>

        {result && <Results result={result} blind={blind} setBlind={setBlind} />}
      </div>
    </main>
  );
}

function Results({ result, blind, setBlind }: { result: MatchResult; blind: boolean; setBlind: (v: boolean) => void }) {
  const bias = result.job_description_bias;
  const best = result.uplift[0];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Score */}
      <section className={card}>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Fit score</p>
        <p className={`mt-2 text-5xl font-semibold tabular-nums ${scoreTone(result.overall_score)}`}>{result.overall_score}</p>
        <p className="mt-1 text-sm text-slate-300">{result.recommendation}</p>
        <p className="mt-1 text-xs text-slate-500">{blind ? "Blind candidate" : result.candidate.name} · {result.candidate.experience_years} yrs</p>
        <ul className="mt-5 space-y-3">
          {Object.entries(result.breakdown).map(([key, value]) => (
            <li key={key}>
              <div className="flex justify-between text-xs text-slate-300">
                <span>{BREAKDOWN_LABELS[key] ?? key}</span>
                <span className="tabular-nums">{value}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-white/10">
                <div className="h-1.5 rounded-full bg-gradient-to-r from-accent to-accent2" style={{ width: `${Math.min(100, value)}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs text-slate-500">Projects and certifications use fixed placeholder values until those parsers exist.</p>
      </section>

      {/* Evidence */}
      <section className={`${card} lg:col-span-2`}>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Why it matched</p>
        {result.job.skills_inferred && (
          <p className="mt-2 text-xs text-slate-500">Required skills inferred from the job description: {result.job.required_skills.join(", ") || "none found"}.</p>
        )}
        {result.matched_skills.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">No required or preferred skills found in this resume.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {result.matched_skills.map((skill) => {
              const quotes = result.evidence[skill] ?? [];
              return (
                <li key={skill} className="rounded-2xl border border-white/10 bg-slate-950/40 p-3">
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">{skill}</span>
                  {quotes.length ? (
                    quotes.map((q, i) => (
                      <p key={i} className="mt-2 border-l-2 border-cyan-400/40 pl-3 text-sm text-slate-300">“{q}”</p>
                    ))
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">Listed, but no sentence in the resume shows it in use.</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Uplift */}
      <section className={card}>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">What would move the needle</p>
        {result.uplift.length === 0 ? (
          <p className="mt-4 text-sm text-slate-300">No required skills are missing.</p>
        ) : (
          <>
            {best && (
              <p className="mt-3 text-sm text-slate-300">
                Adding <span className="font-semibold text-white">{best.skill}</span> lifts the score to{" "}
                <span className="tabular-nums text-white">{best.new_score}</span> ({best.new_recommendation}).
              </p>
            )}
            <ul className="mt-4 space-y-2">
              {result.uplift.map((u) => (
                <li key={u.skill} className="flex items-center justify-between rounded-xl bg-slate-950/40 px-3 py-2 text-sm">
                  <span className="text-rose-200">{u.skill}</span>
                  <span className="tabular-nums text-emerald-300">+{u.points}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">Useful for interview focus or a candidate development plan.</p>
          </>
        )}
      </section>

      {/* JD bias */}
      <section className={card}>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Job description check</p>
        <div className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${RISK_STYLE[bias.risk]}`}>
          Inclusivity {bias.inclusivity_score}/100 · {bias.risk} risk
        </div>
        {bias.flags.length === 0 ? (
          <p className="mt-4 text-sm text-slate-300">No exclusionary or coded wording found.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {bias.flags.map((f) => (
              <li key={`${f.category}-${f.phrase}`} className="text-sm">
                <p>
                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-200">“{f.phrase}”</span>{" "}
                  <span className="text-xs uppercase tracking-wider text-slate-500">{f.category}</span>
                </p>
                <p className="mt-1 text-slate-400">{f.why}</p>
                <p className="text-cyan-200">Try: {f.suggestion}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Blind review */}
      <section className={card}>
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Blind review</p>
          <button
            type="button"
            onClick={() => setBlind(!blind)}
            className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200 hover:bg-white/10"
          >
            {blind ? "Blind on" : "Blind off"}
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {result.blind_review.total_redactions} identity signals hidden
          {Object.keys(result.blind_review.redaction_counts).length > 0 &&
            `: ${Object.entries(result.blind_review.redaction_counts).map(([k, v]) => `${v} ${k}`).join(", ")}`}
        </p>
        <p className="mt-3 max-h-72 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
          {blind ? result.blind_review.text : result.candidate.text}
        </p>
      </section>
    </div>
  );
}
