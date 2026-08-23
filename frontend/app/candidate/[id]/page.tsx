"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CandidateRecord, getCandidateById, toggleCandidateSaved, updateCandidateRecord } from "../../../lib/candidates";

export default function CandidateDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [candidate, setCandidate] = useState<CandidateRecord | null>(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("Shortlisted");

  useEffect(() => {
    const auth = window.localStorage.getItem("intellihire_auth");
    if (!auth) {
      router.replace("/login");
      return;
    }

    const loaded = getCandidateById(params.id) ?? null;
    setCandidate(loaded);
    if (loaded) {
      setNotes(loaded.recruiterNotes ?? "");
      setStatus(loaded.status ?? "Shortlisted");
    }
  }, [params.id, router]);

  const handleScrollToResume = () => {
    document.getElementById("resume-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSaveCandidate = () => {
    if (!candidate) return;
    const next = toggleCandidateSaved(candidate.id);
    setCandidate(next ?? candidate);
  };

  const handleStatusChange = (nextStatus: string) => {
    if (!candidate) return;
    const updated = updateCandidateRecord({ ...candidate, status: nextStatus, interviewStage: nextStatus === "Interview" ? "Final round" : candidate.interviewStage ?? "Screening" });
    setCandidate(updated);
    setStatus(nextStatus);
  };

  const handleNoteSave = () => {
    if (!candidate) return;
    const updated = updateCandidateRecord({ ...candidate, recruiterNotes: notes, status });
    setCandidate(updated);
  };

  if (!candidate) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-6 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">Candidate not found</p>
          <h1 className="mt-4 text-3xl font-semibold">No record for this profile</h1>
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
            <h1 className="mt-3 text-4xl font-semibold">{candidate.name}</h1>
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
              className="inline-flex rounded-full bg-accent px-5 py-3 text-sm font-semibold text-black hover:bg-violet-500"
            >
              {candidate.isSaved ? "Saved" : "Save candidate"}
            </button>
          </div>
        </div>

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
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10"
          >
            Schedule interview
          </button>
          <button
            type="button"
            onClick={() => handleStatusChange("Shortlisted")}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white hover:bg-white/10"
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
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.experience} years</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Email</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.email}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Location</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.location}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Interview stage</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.interviewStage ?? "Screening"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-400">Source</p>
                  <p className="mt-2 text-xl font-semibold text-white">{candidate.source}</p>
                </div>
              </div>
            </section>

            <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Summary</p>
              <p className="mt-4 text-slate-200">{candidate.summary}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Strength</p>
                  <p className="mt-2 text-sm text-white">High technical fit</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Fit signal</p>
                  <p className="mt-2 text-sm text-white">87% match</p>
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
                {candidate.resumeText}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-[2rem] border border-white/10 bg-surface2 p-6 shadow-glow">
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">AI score</p>
              <div className="mt-4 flex items-end gap-3">
                <span className="text-5xl font-semibold text-white">94</span>
                <span className="pb-2 text-sm text-slate-400">/ 100</span>
              </div>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-accent to-cyan-400" />
              </div>
              <p className="mt-4 text-sm text-slate-300">Strong alignment with role requirements, especially Python, data systems, and product execution.</p>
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
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black hover:bg-violet-500"
                >
                  Save note
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
