"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "../../../lib/auth";
import {
  CandidateRecord,
  CandidateChanges,
  CandidateStatus,
  getCandidate,
  scoreCandidate,
  updateCandidate,
} from "../../../lib/candidates";

const FIELD =
  "w-full rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400";

export default function CandidateDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { user } = useRequireAuth();
  // undefined while loading, null when not found in this organization.
  const [candidate, setCandidate] = useState<CandidateRecord | null | undefined>(undefined);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("Shortlisted");
  const [showScoreForm, setShowScoreForm] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [minimumYears, setMinimumYears] = useState(0);
  const [isScoring, setIsScoring] = useState(false);
  const [scoreError, setScoreError] = useState("");

  useEffect(() => {
    if (!user) return;
    getCandidate(params.id)
      .then((loaded) => {
        setCandidate(loaded);
        if (loaded) {
          setNotes(loaded.recruiterNotes);
          setStatus(loaded.status);
        }
      })
      .catch((error) => setLoadError(error instanceof Error ? error.message : "Could not load this candidate."));
  }, [params.id, user]);

  const save = async (changes: CandidateChanges) => {
    if (!candidate) return null;
    setIsSaving(true);
    setActionError("");
    try {
      const updated = await updateCandidate(candidate.id, changes);
      setCandidate(updated);
      return updated;
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save changes.");
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleScrollToResume = () => {
    document.getElementById("resume-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSaveCandidate = () => {
    if (!candidate) return;
    void save({ isSaved: !candidate.isSaved });
  };

  const handleStatusChange = async (nextStatus: CandidateStatus) => {
    if (!candidate) return;
    const updated = await save({
      status: nextStatus,
      interviewStage: nextStatus === "Interview" ? "Final round" : candidate.interviewStage,
    });
    if (updated) setStatus(updated.status);
  };

  const handleScore = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!candidate) return;
    if (!jobDescription.trim()) {
      setScoreError("Paste the job description to score against.");
      return;
    }
    setIsScoring(true);
    setScoreError("");
    try {
      const updated = await scoreCandidate(candidate.id, {
        jobTitle: jobTitle.trim() || "Untitled role",
        jobDescription,
        requiredSkills,
        minimumYears,
      });
      setCandidate(updated);
      setShowScoreForm(false);
    } catch (error) {
      setScoreError(error instanceof Error ? error.message : "Scoring failed. Is the API running?");
    } finally {
      setIsScoring(false);
    }
  };

  const handleNoteSave = async () => {
    const updated = await save({ recruiterNotes: notes, status: status as CandidateStatus });
    if (updated) {
      setNotesSaved(true);
      window.setTimeout(() => setNotesSaved(false), 2000);
    }
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-6 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Checking recruiter access...</div>
      </main>
    );
  }

  if (candidate === undefined && !loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-6 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Loading candidate...</div>
      </main>
    );
  }

  if (!candidate) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-6 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">Candidate not found</p>
          <h1 className="mt-4 text-3xl font-semibold">{loadError || "No record for this profile"}</h1>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-6 inline-flex rounded-full bg-accent px-5 py-3 font-semibold text-black"
          >
            Back to dashboard
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">Profile review</p>
            <h1 className="mt-3 flex flex-wrap items-center gap-3 text-4xl font-semibold">
              {candidate.name}
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm hover:bg-white/10"
            >
              Back to dashboard
            </button>
            <button
              type="button"
              onClick={handleSaveCandidate}
              disabled={isSaving}
              className="inline-flex rounded-full bg-accent px-5 py-3 text-sm font-semibold text-black hover:bg-violet-500 disabled:opacity-60"
            >
              {candidate.isSaved ? "Saved" : "Save candidate"}
            </button>
          </div>
        </div>

        {actionError && (
          <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">{actionError}</div>
        )}

        <div className="mb-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleScrollToResume}
            className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-sm text-cyan-100"
          >
            View resume
          </button>
          <button
            type="button"
            onClick={() => handleStatusChange("Interview")}
            disabled={isSaving}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10 disabled:opacity-60"
          >
            Schedule interview
          </button>
          <button
            type="button"
            onClick={() => handleStatusChange("Shortlisted")}
            disabled={isSaving}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10 disabled:opacity-60"
          >
            Shortlist
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Candidate overview</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-slate-400">Role</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.role}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Experience</p>
                  <p className="mt-2 text-xl font-semibold text-white">
                    {candidate.experience ? `${candidate.experience} years` : <span className="text-slate-500">Not stated</span>}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Email</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.email || <span className="text-slate-500">Not found</span>}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Location</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.location || <span className="text-slate-500">Not found</span>}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Interview stage</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.interviewStage ?? "Screening"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Source</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.source || <span className="text-slate-500">Unknown</span>}</p>
                </div>
              </div>
            </section>

            <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Summary</p>
              <p className="mt-4 text-slate-200">{candidate.summary}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Matched skills</p>
                  <p className="mt-2 text-sm text-white">
                    {candidate.match ? candidate.match.matched.join(", ") || "None" : <span className="text-slate-500">Not scored</span>}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Fit signal</p>
                  <p className="mt-2 text-sm text-white">
                    {candidate.match ? candidate.match.recommendation : <span className="text-slate-500">Not scored</span>}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Hiring note</p>
                  <p className="mt-2 text-sm text-white">{candidate.status ?? "New"}</p>
                </div>
              </div>
            </section>

            <section id="resume-panel" className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Resume text</p>
              <div className="mt-4 rounded-3xl border border-white/10 bg-slate-950/50 p-5 text-sm leading-7 text-slate-200 whitespace-pre-wrap">
                {candidate.resumeText || <span className="text-slate-500">No readable resume text was extracted.</span>}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Fit score</p>
              {candidate.match ? (
                <>
                  <div className="mt-4 flex items-end gap-3">
                    <span className="text-5xl font-semibold tabular-nums text-white">{candidate.match.score}</span>
                    <span className="pb-2 text-sm text-slate-400">/ 100</span>
                  </div>
                  <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-accent to-cyan-400"
                      style={{ width: `${Math.min(100, candidate.match.score)}%` }}
                    />
                  </div>
                  <p className="mt-4 text-sm text-slate-300">
                    {candidate.match.recommendation} for <span className="text-white">{candidate.match.jobTitle}</span>.
                    {candidate.match.missing.length > 0 && <> Missing: {candidate.match.missing.join(", ")}.</>}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">Scored {new Date(candidate.match.scoredAt).toLocaleString()}</p>
                </>
              ) : (
                <p className="mt-4 text-sm text-slate-400">Not scored yet. A fit score only means something against a specific job.</p>
              )}

              {showScoreForm ? (
                <form onSubmit={handleScore} className="mt-5 space-y-3">
                  <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Job title" className={FIELD} />
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    rows={5}
                    maxLength={20000}
                    placeholder="Paste the job description"
                    className={FIELD}
                  />
                  <input
                    value={requiredSkills}
                    onChange={(e) => setRequiredSkills(e.target.value)}
                    placeholder="Required skills, comma-separated (optional)"
                    className={FIELD}
                  />
                  <label className="flex items-center justify-between gap-3 text-sm text-slate-300">
                    Minimum years
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={minimumYears}
                      onChange={(e) => setMinimumYears(Number(e.target.value) || 0)}
                      className="w-24 rounded-2xl border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"
                    />
                  </label>
                  {scoreError && <p className="text-sm text-rose-300">{scoreError}</p>}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isScoring}
                      className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-violet-500 disabled:opacity-60"
                    >
                      {isScoring ? "Scoring..." : "Score"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowScoreForm(false)}
                      className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowScoreForm(true)}
                    className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-violet-500"
                  >
                    {candidate.match ? "Re-score against a job" : "Score against a job"}
                  </button>
                  <Link href="/dashboard/match" className="text-sm text-cyan-300 hover:text-cyan-200">
                    Full breakdown in Match Studio
                  </Link>
                </div>
              )}
            </section>

            <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Skills</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {candidate.skills.map((skill) => (
                  <span key={skill} className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-100">
                    {skill}
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Recruiter notes</p>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={5}
                className="mt-4 w-full rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-sm text-white outline-none focus:border-cyan-400"
                placeholder="Add review notes for this candidate..."
              />
              <div className="mt-4 flex items-center justify-between">
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="rounded-full border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-white"
                >
                  <option value="New">New</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview">Interview</option>
                  <option value="Rejected">Rejected</option>
                </select>
                <button
                  type="button"
                  onClick={handleNoteSave}
                  disabled={isSaving}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-violet-500 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : notesSaved ? "Saved ✓" : "Save note"}
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
