import { authFetch } from "./auth";

/** The latest real fit score from the matching engine, saved on the candidate by the backend. */
export type CandidateMatch = {
  score: number;
  recommendation: string;
  jobTitle: string;
  matched: string[];
  missing: string[];
  scoredAt: string;
};

export type CandidateStatus = "New" | "Shortlisted" | "Interview" | "Rejected";

export type CandidateRecord = {
  id: string;
  name: string;
  email: string;
  location: string;
  experience: number;
  role: string;
  skills: string[];
  summary: string;
  resumeText: string;
  source: string;
  isSaved: boolean;
  interviewStage: string;
  recruiterNotes: string;
  status: string;
  match?: CandidateMatch;
  createdAt: string;
  updatedAt: string;
};

type ApiCandidate = {
  id: string;
  name: string;
  email: string | null;
  location: string | null;
  total_experience_years: number;
  resume_text: string | null;
  skills: string[];
  role: string | null;
  summary: string | null;
  source: string | null;
  status: string;
  interview_stage: string;
  recruiter_notes: string | null;
  is_saved: boolean;
  fit: {
    score: number;
    recommendation: string;
    job_title: string;
    matched: string[];
    missing: string[];
    scored_at: string;
  } | null;
  created_at: string;
  updated_at: string;
};

/** The API sends UTC timestamps without a zone; mark them as UTC so the browser doesn't read them as local time. */
function utc(timestamp: string) {
  return /[zZ]|[+-]\d\d:?\d\d$/.test(timestamp) ? timestamp : `${timestamp}Z`;
}

function fromApi(c: ApiCandidate): CandidateRecord {
  return {
    id: c.id,
    name: c.name,
    email: c.email ?? "",
    location: c.location ?? "",
    experience: c.total_experience_years ?? 0,
    role: c.role ?? "Role not detected",
    skills: c.skills ?? [],
    summary: c.summary ?? "",
    resumeText: c.resume_text ?? "",
    source: c.source ?? "",
    isSaved: c.is_saved,
    interviewStage: c.interview_stage,
    recruiterNotes: c.recruiter_notes ?? "",
    status: c.status,
    match: c.fit
      ? {
          score: c.fit.score,
          recommendation: c.fit.recommendation,
          jobTitle: c.fit.job_title,
          matched: c.fit.matched,
          missing: c.fit.missing,
          scoredAt: utc(c.fit.scored_at),
        }
      : undefined,
    createdAt: utc(c.created_at),
    updatedAt: utc(c.updated_at),
  };
}

async function errorMessage(response: Response, fallback: string) {
  if (response.status === 401) return "Your session has expired. Please sign in again.";
  const body = await response.json().catch(() => null);
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return fallback;
}

async function candidateFrom(response: Response, fallback: string) {
  if (!response.ok) throw new Error(await errorMessage(response, fallback));
  return fromApi(await response.json());
}

/** All candidates in the signed-in user's organization, newest first. */
export async function listCandidates(): Promise<CandidateRecord[]> {
  const response = await authFetch("/api/candidates");
  if (!response.ok) throw new Error(await errorMessage(response, `Could not load candidates (${response.status})`));
  return ((await response.json()) as ApiCandidate[]).map(fromApi);
}

/** One candidate, or null if it doesn't exist in this organization. */
export async function getCandidate(id: string): Promise<CandidateRecord | null> {
  const response = await authFetch(`/api/candidates/${encodeURIComponent(id)}`);
  if (response.status === 404 || response.status === 422) return null;
  return candidateFrom(response, `Could not load candidate (${response.status})`);
}

/** Parse a resume on the server and save it as a candidate. */
export async function uploadCandidate(file: File): Promise<CandidateRecord> {
  const form = new FormData();
  form.append("file", file);
  const response = await authFetch("/api/candidates/upload", { method: "POST", body: form });
  return candidateFrom(response, `Upload failed (${response.status})`);
}

export type CandidateChanges = Partial<{
  status: CandidateStatus;
  interviewStage: string;
  recruiterNotes: string;
  isSaved: boolean;
}>;

export async function updateCandidate(id: string, changes: CandidateChanges): Promise<CandidateRecord> {
  const response = await authFetch(`/api/candidates/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: changes.status,
      interview_stage: changes.interviewStage,
      recruiter_notes: changes.recruiterNotes,
      is_saved: changes.isSaved,
    }),
  });
  return candidateFrom(response, `Could not save changes (${response.status})`);
}

/** Score a candidate's resume against a job with the real matching engine; the result is saved. */
export async function scoreCandidate(
  id: string,
  job: { jobTitle: string; jobDescription: string; requiredSkills?: string; minimumYears?: number },
): Promise<CandidateRecord> {
  const response = await authFetch(`/api/candidates/${encodeURIComponent(id)}/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      job_title: job.jobTitle,
      job_description: job.jobDescription,
      required_skills: (job.requiredSkills ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      minimum_years: job.minimumYears ?? 0,
    }),
  });
  return candidateFrom(response, `Scoring failed (${response.status})`);
}

export function getCandidateInsights(candidates: CandidateRecord[]) {
  const shortlisted = candidates.filter((candidate) => candidate.status === "Shortlisted").length;
  const avgExperience = candidates.length
    ? Math.round(candidates.reduce((sum, candidate) => sum + candidate.experience, 0) / candidates.length)
    : 0;
  const topSkills = Array.from(new Set(candidates.flatMap((candidate) => candidate.skills))).slice(0, 6);
  const scored = candidates.filter((candidate) => candidate.match);
  // null when nothing has been scored yet: never invent an average.
  const avgFit = scored.length
    ? Math.round(scored.reduce((sum, candidate) => sum + (candidate.match?.score ?? 0), 0) / scored.length)
    : null;

  return {
    shortlisted,
    avgExperience,
    avgFit,
    scoredCount: scored.length,
    topSkills,
  };
}

/** Sort key: real fit score, unscored candidates last (most recently updated first). */
export function compareByFit(a: CandidateRecord, b: CandidateRecord) {
  const scoreA = a.match?.score ?? -1;
  const scoreB = b.match?.score ?? -1;
  if (scoreA !== scoreB) return scoreB - scoreA;
  return b.updatedAt.localeCompare(a.updatedAt);
}
