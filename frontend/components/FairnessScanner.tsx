"use client";

import { useState } from "react";
import { BiasReport, checkJobDescription } from "../lib/match";

const BIAS_CATEGORY_LABELS: Record<string, string> = {
  gendered: "Gendered language",
  "masculine-coded": "Masculine-coded wording",
  age: "Age signals",
  ability: "Physical ability",
  culture: "Origin & culture",
};

const RISK_PANEL: Record<BiasReport["risk"], { box: string; label: string; text: string }> = {
  low: { box: "border-emerald-500/30 bg-emerald-500/10", label: "text-emerald-300", text: "Low bias risk" },
  medium: { box: "border-amber-500/30 bg-amber-500/10", label: "text-amber-300", text: "Medium bias risk" },
  high: { box: "border-rose-500/30 bg-rose-500/10", label: "text-rose-300", text: "High bias risk" },
  unknown: { box: "border-white/10 bg-white/5", label: "text-slate-400", text: "Not enough text to judge" },
};

type Props = {
  /** Pre-filled job description, e.g. a sample for the public landing page. */
  initialText?: string;
  /** Larger heading for the landing page. */
  hero?: boolean;
};

/** Job description bias check: the real "AI fairness radar", shared by the landing page and dashboard. */
export default function FairnessScanner({ initialText = "", hero = false }: Props) {
  const [jobDescription, setJobDescription] = useState(initialText);
  const [report, setReport] = useState<BiasReport | null>(null);
  const [error, setError] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  const scan = async () => {
    if (!jobDescription.trim()) {
      setError("Paste a job description to scan.");
      return;
    }
    setIsScanning(true);
    setError("");
    try {
      setReport(await checkJobDescription(jobDescription));
    } catch (err) {
      setReport(null);
      setError(err instanceof Error ? err.message : "Scan failed. Is the API running?");
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Novelty feature</p>
            <h2 className={`mt-2 font-semibold text-white ${hero ? "text-4xl" : "text-2xl"}`}>AI fairness radar</h2>
          </div>
          <button
            type="button"
            onClick={scan}
            disabled={isScanning}
            className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isScanning ? "Scanning..." : report ? "Scan again" : "Run fairness scan"}
          </button>
        </div>

        <label className="mt-6 block">
          <span className="mb-2 block text-sm text-slate-300">Job description</span>
          <textarea
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            rows={5}
            maxLength={20000}
            placeholder="Paste a job posting to check it for gendered, age-coded or exclusionary wording before it goes live."
            className="block w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
        </label>

        <ul className="mt-6 space-y-3">
          {Object.entries(BIAS_CATEGORY_LABELS).map(([category, label]) => {
            const count = report?.categories[category];
            return (
              <li
                key={category}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm"
              >
                <span className="text-slate-300">{label}</span>
                {count === undefined ? (
                  <span className="text-slate-500">Not scanned</span>
                ) : count === 0 ? (
                  <span className="text-emerald-300">Clear</span>
                ) : (
                  <span className="text-rose-300">{count} flagged</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
        <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Scan output</p>
        {error ? (
          <div className="mt-5 rounded-3xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">{error}</div>
        ) : !report ? (
          <div className="mt-5 rounded-3xl border border-white/10 bg-white/5 p-5">
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Status</p>
            <p className="mt-3 text-lg font-semibold text-white">No scan run yet</p>
          </div>
        ) : (
          <>
            <div className={`mt-5 rounded-3xl border p-5 ${RISK_PANEL[report.risk].box}`}>
              <p className={`text-xs uppercase tracking-[0.3em] ${RISK_PANEL[report.risk].label}`}>Status</p>
              <p className="mt-3 text-lg font-semibold text-white">
                {RISK_PANEL[report.risk].text} • inclusivity {report.inclusivity_score}/100
              </p>
            </div>
            {report.flags.length === 0 ? (
              <p className="mt-5 text-sm text-slate-300">No exclusionary or coded wording found.</p>
            ) : (
              <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">
                {report.flags.map((flag) => (
                  <li key={`${flag.category}-${flag.phrase}`} className="text-sm">
                    <p>
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-200">“{flag.phrase}”</span>{" "}
                      <span className="text-xs uppercase tracking-wider text-slate-500">
                        {BIAS_CATEGORY_LABELS[flag.category] ?? flag.category}
                      </span>
                    </p>
                    <p className="mt-1 text-slate-400">{flag.why}</p>
                    <p className="text-cyan-200">Try: {flag.suggestion}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className="mt-5 text-sm text-slate-400">
          Rule-based check: every flag names the exact phrase and why it matters. It catches common patterns, not all bias,
          so a person should still review the posting.
        </p>
      </div>
    </div>
  );
}
