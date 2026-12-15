"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import FairnessScanner from "./FairnessScanner";
import { matchResume, MatchResult } from "../lib/match";

// Live review demo: a fictional candidate scored by the real matching API (same as Match Studio).
const SAMPLE_RESUME = `Sam Rivera
Backend Engineer
Backend engineer with 6 years of experience building data-heavy APIs.
Designed and shipped FastAPI services in Python serving 2M requests a day.
Modelled and tuned PostgreSQL schemas, cutting p95 query time by 40%.
Containerised services with Docker and deployed them to AWS.
Mentored three junior engineers and led code reviews.`;

const SAMPLE_REVIEW_JOB = {
  jobDescription:
    "Backend engineer to build and scale Python APIs. You will design FastAPI services, model PostgreSQL data, and build event pipelines with Kafka. Experience with AWS and Docker is a plus.",
  requiredSkills: "Python, FastAPI, PostgreSQL, Kafka",
  preferredSkills: "AWS, Docker",
  minimumYears: 4,
};

const BREAKDOWN_LABELS: Record<string, string> = {
  skill: "Skills",
  semantic: "Context match",
  experience: "Experience",
  education: "Education",
  project: "Projects",
  certification: "Certifications",
};

function recommendationSummary(result: MatchResult) {
  const matched = result.matched_skills.length ? `Matches ${result.matched_skills.join(", ")}.` : "No listed skills matched.";
  const top = result.uplift[0];
  const gap = top
    ? ` Missing ${result.missing_skills.join(", ")}: adding ${top.skill} would add ${top.points} points (${top.new_recommendation}).`
    : " No required skills missing.";
  return `${result.recommendation}. ${matched}${gap}`;
}

const SAMPLE_JOB_DESCRIPTION =
  "We're hiring a young, energetic rockstar developer to join our team. He will crush deadlines and thrive in our work hard, play hard culture. Native English speaker preferred.";

export default function HeroSection() {
  const [review, setReview] = useState<MatchResult | null>(null);
  const [reviewError, setReviewError] = useState("");
  const [isReviewing, setIsReviewing] = useState(false);

  const runLiveReview = async () => {
    setIsReviewing(true);
    setReviewError("");
    try {
      const file = new File([SAMPLE_RESUME], "sam-rivera.txt", { type: "text/plain" });
      setReview(await matchResume({ file, ...SAMPLE_REVIEW_JOB }));
    } catch (err) {
      setReview(null);
      setReviewError(err instanceof Error ? err.message : "Review failed. Is the API running?");
    } finally {
      setIsReviewing(false);
    }
  };

  return (
    <div className="space-y-10">
      <section id="fairness">
        <FairnessScanner hero initialText={SAMPLE_JOB_DESCRIPTION} />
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
                <p className="mt-2 text-2xl font-semibold text-white">
                  {review ? `${review.overall_score} / 100` : "Not run yet"}
                </p>
                <p className="mt-1 text-xs text-slate-500">Sample: Sam Rivera · Backend Engineer</p>
              </div>
              <button
                type="button"
                onClick={runLiveReview}
                disabled={isReviewing}
                className="rounded-3xl border border-cyan-400/30 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.3em] text-cyan-200 transition hover:border-cyan-300/50 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isReviewing ? "Reviewing..." : review ? "Run again" : "Live review"}
              </button>
            </div>
            <div className="rounded-[2rem] bg-[#070b1c] p-5 shadow-inner">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Score breakdown</p>
              {review ? (
                <ul className="mt-4 space-y-3">
                  {Object.entries(review.breakdown).map(([key, value]) => (
                    <li key={key}>
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>{BREAKDOWN_LABELS[key] ?? key}</span>
                        <span className="tabular-nums">{value}</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-white/10">
                        <div className="h-2 rounded-full bg-gradient-to-r from-accent to-cyan-400" style={{ width: `${Math.min(100, value)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-400">
                  Click <span className="text-cyan-200">Live review</span> to score a sample resume against a sample backend role with the real matching engine.
                </p>
              )}
              {review && (
                <p className="mt-4 text-xs text-slate-500">Projects and certifications use fixed placeholder values until those parsers exist.</p>
              )}
            </div>
            <div id="pricing" className="rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">AI recommendation</p>
              {reviewError ? (
                <p className="mt-3 text-base text-rose-300">{reviewError}</p>
              ) : review ? (
                <>
                  <p className="mt-3 text-base text-white">{recommendationSummary(review)}</p>
                  {review.matched_skills[0] && review.evidence[review.matched_skills[0]]?.[0] && (
                    <p className="mt-3 border-l-2 border-cyan-400/40 pl-3 text-slate-400">
                      Evidence for {review.matched_skills[0]}: “{review.evidence[review.matched_skills[0]][0]}”
                    </p>
                  )}
                  <a href="/dashboard/match" className="mt-3 inline-block text-cyan-300 hover:text-cyan-200">
                    Try your own resume in Match Studio →
                  </a>
                </>
              ) : (
                <p className="mt-3 text-base text-slate-400">No review run yet.</p>
              )}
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
