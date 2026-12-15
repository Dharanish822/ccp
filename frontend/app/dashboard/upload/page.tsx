"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, useState } from "react";
import { useRequireAuth } from "../../../lib/auth";
import { createCandidateFromUpload } from "../../../lib/candidates";

export default function UploadPage() {
  const router = useRouter();
  const { user } = useRequireAuth();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setIsError(true);
      setMessage("Please select a resume file first.");
      return;
    }

    setIsUploading(true);
    try {
      const candidate = await createCandidateFromUpload(file);
      setIsError(false);
      setMessage(`Resume parsed successfully for ${candidate.name}.`);
      setTimeout(() => router.push(`/candidate/${candidate.id}`), 600);
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : "Upload failed. Please try another file.");
    } finally {
      setIsUploading(false);
    }
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 p-8 text-center shadow-glow">Checking recruiter access...</div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-surface via-surface2 to-black px-4 py-10">
      <div className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-glow backdrop-blur-xl">
        <div className="mb-8 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">Upload resume</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Screen a candidate</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm text-slate-300">Choose resume file</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileChange}
              className="block w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-200 file:mr-4 file:rounded-full file:border-0 file:bg-accent file:px-4 file:py-2 file:font-semibold file:text-black"
            />
          </label>

          <button
            type="submit"
            disabled={!file || isUploading}
            className="w-full rounded-full bg-accent px-4 py-3 text-sm font-semibold text-black transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isUploading ? "Processing resume..." : "Upload and analyze"}
          </button>
        </form>

        {message && (
          <div
            className={`mt-6 rounded-2xl border p-4 text-sm ${
              isError ? "border-rose-500/30 bg-rose-500/10 text-rose-200" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            {message}
          </div>
        )}

        <div className="mt-6 text-center text-sm text-slate-400">
          <Link href="/dashboard" className="text-cyan-300 hover:text-cyan-200">
            Return to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
