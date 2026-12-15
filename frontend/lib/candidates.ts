import { API_BASE } from "./api";
import { matchResume, MatchInput } from "./match";

/** A real fit score from the matching engine, saved when a recruiter scores a candidate against a job. */
export type CandidateMatch = {
  score: number;
  recommendation: string;
  jobTitle: string;
  matched: string[];
  missing: string[];
  scoredAt: string;
};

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
  isSaved?: boolean;
  interviewStage?: string;
  recruiterNotes?: string;
  status?: string;
  match?: CandidateMatch;
  createdAt: string;
  updatedAt: string;
};

const STORAGE_KEY = "intellihire_candidates";
export const SAMPLE_SOURCE = "demo-seed";

export function isSampleCandidate(candidate: CandidateRecord) {
  return candidate.source === SAMPLE_SOURCE;
}

const demoCandidates: CandidateRecord[] = [
  {
    id: "cand-1",
    name: "Avery Thompson",
    email: "avery.thompson@company.com",
    location: "Seattle, WA",
    experience: 6,
    role: "Senior ML Engineer",
    skills: ["Python", "Machine Learning", "SQL", "AWS"],
    summary: "Skills found: Python, Machine Learning, SQL, AWS. 6 years of experience mentioned.",
    resumeText: [
      "Avery Thompson",
      "Senior ML Engineer, 6 years of experience",
      "Built machine learning ranking pipelines in Python serving product recommendations.",
      "Wrote SQL feature pipelines and model monitoring dashboards.",
      "Deployed and monitored models on AWS.",
    ].join("\n"),
    source: "demo-seed",
    isSaved: true,
    interviewStage: "Final round",
    recruiterNotes: "Strong product and ML execution with measurable business outcomes.",
    status: "Shortlisted",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "cand-2",
    name: "Priya Shah",
    email: "priya.shah@company.com",
    location: "Austin, TX",
    experience: 5,
    role: "Full Stack Engineer",
    skills: ["React", "Node.js", "TypeScript", "PostgreSQL"],
    summary: "Skills found: React, Node.js, TypeScript, PostgreSQL. 5 years of experience mentioned.",
    resumeText: [
      "Priya Shah",
      "Full Stack Engineer, 5 years of experience",
      "Delivered customer-facing workflow features with React and TypeScript.",
      "Built Node.js services backed by PostgreSQL.",
    ].join("\n"),
    source: "demo-seed",
    isSaved: false,
    interviewStage: "Screening",
    recruiterNotes: "Strong UI and system design fundamentals.",
    status: "New",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function isLikelyBinaryText(value: string) {
  if (!value) return false;

  const suspiciousChars = (value.match(/[\x00-\x08\x0E-\x1F\x7F]/g) ?? []).length;
  const printableRatio = (value.replace(/[\r\n\t\x20-\x7E]/g, "").length || 1) / Math.max(value.length, 1);

  return suspiciousChars > 0 || printableRatio > 0.35;
}

/** Factual summary of what was found in the resume. No judgement: scoring happens against a job. */
function describeCandidate(skills: string[], experience: number) {
  const parts = [
    skills.length ? `Skills found: ${skills.slice(0, 5).join(", ")}.` : "No listed skills detected.",
    experience ? `${experience} years of experience mentioned.` : "Years of experience not stated.",
  ];
  return parts.join(" ");
}

function generateCandidateFromText(file: File, text: string): CandidateRecord {
  const name = file.name.replace(/\.[^.]+$/, "") || "New Candidate";
  const normalizedText = isLikelyBinaryText(text) ? "" : text;
  const emailMatch = normalizedText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const experienceMatch = normalizedText.match(/(\d+)\s*(\+?\s*years?|yrs?)/i);
  const keywords = [
    "python",
    "react",
    "sql",
    "aws",
    "machine learning",
    "javascript",
    "typescript",
    "node",
    "leadership",
    "product",
    "data analysis",
    "etl",
  ];

  const skills = keywords.filter((keyword) => normalizedText.toLowerCase().includes(keyword));
  const experience = experienceMatch ? Number(experienceMatch[1]) : 0;
  // A keyword guess, not a parsed fact: anything without a clear signal stays unknown.
  const role =
    /react|node|javascript|typescript/i.test(normalizedText)
      ? "Full Stack Engineer"
      : /python|machine learning/i.test(normalizedText)
        ? "ML Engineer"
        : "Role not detected";

  const summary = describeCandidate(skills, experience);

  return {
    id: `cand-${Date.now()}`,
    name,
    email: emailMatch?.[0] ?? "",
    location: "",
    experience,
    role,
    skills: [...new Set(skills.map((skill) => skill.replace(/\b\w/g, (ch) => ch.toUpperCase())))],
    summary,
    resumeText: normalizedText,
    source: file.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getCandidates(): CandidateRecord[] {
  if (typeof window === "undefined") {
    return demoCandidates;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demoCandidates));
    return demoCandidates;
  }

  try {
    return JSON.parse(raw) as CandidateRecord[];
  } catch {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demoCandidates));
    return demoCandidates;
  }
}

export function saveCandidates(candidates: CandidateRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(candidates));
}

export function getCandidateById(id: string) {
  return getCandidates().find((candidate) => candidate.id === id);
}

export function addCandidate(candidate: CandidateRecord) {
  const candidates = getCandidates();
  const updated = [candidate, ...candidates];
  saveCandidates(updated);
  return candidate;
}

export function updateCandidateRecord(candidate: CandidateRecord) {
  const candidates = getCandidates();
  const merged = candidates.map((item) => (item.id === candidate.id ? { ...item, ...candidate, updatedAt: new Date().toISOString() } : item));
  saveCandidates(merged);
  return merged.find((item) => item.id === candidate.id) ?? candidate;
}

export function toggleCandidateSaved(id: string) {
  const candidates = getCandidates();
  const next = candidates.map((candidate) =>
    candidate.id === id ? { ...candidate, isSaved: !candidate.isSaved, status: !candidate.isSaved ? "Shortlisted" : "New", updatedAt: new Date().toISOString() } : candidate,
  );
  saveCandidates(next);
  return next.find((candidate) => candidate.id === id) ?? null;
}

export function getCandidateInsights(candidates: CandidateRecord[]) {
  const shortlisted = candidates.filter((candidate) => candidate.isSaved !== false || candidate.status === "Shortlisted").length;
  const avgExperience = candidates.length
    ? Math.round(candidates.reduce((sum, candidate) => sum + candidate.experience, 0) / candidates.length)
    : 0;
  const topSkills = Array.from(
    new Set(candidates.flatMap((candidate) => candidate.skills)),
  ).slice(0, 6);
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

/** Score a saved candidate's resume against a job with the real matching engine and store the result. */
export async function scoreCandidate(
  candidate: CandidateRecord,
  job: Omit<MatchInput, "file"> & { jobTitle: string },
) {
  if (!candidate.resumeText.trim()) {
    throw new Error("This candidate has no resume text to score.");
  }
  const file = new File([candidate.resumeText], `${candidate.id}.txt`, { type: "text/plain" });
  const result = await matchResume({ ...job, file });
  return updateCandidateRecord({
    ...candidate,
    match: {
      score: result.overall_score,
      recommendation: result.recommendation,
      jobTitle: job.jobTitle,
      matched: result.matched_skills,
      missing: result.missing_skills,
      scoredAt: new Date().toISOString(),
    },
  });
}

export async function createCandidateFromUpload(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  try {
    if (extension === "pdf" || extension === "txt" || extension === "doc" || extension === "docx") {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE}/api/resumes/parse`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const payload = await response.json();
        const parsedText = payload.text || payload.resume_text || "";
        const candidate = generateCandidateFromText(file, parsedText);

        return addCandidate({
          ...candidate,
          name: payload.name || candidate.name,
          email: payload.email || candidate.email,
          location: payload.location || candidate.location,
          experience: Number(payload.experience_years ?? candidate.experience),
          skills: Array.isArray(payload.skills) && payload.skills.length > 0 ? payload.skills : candidate.skills,
          summary: describeCandidate(
            Array.isArray(payload.skills) && payload.skills.length > 0 ? payload.skills : candidate.skills,
            Number(payload.experience_years ?? candidate.experience),
          ),
          isSaved: true,
          interviewStage: "Screening",
          status: "New",
        });
      }
    }
  } catch {
    // fall back to local parsing if the backend is unavailable
  }

  // The parser API was unreachable or rejected the file. Plain text can still be read here;
  // PDF and Word files cannot, so fail instead of inventing a profile.
  if (extension !== "txt") {
    throw new Error("The resume parser could not read this file. Check that the API is running, or upload a .txt resume.");
  }
  const text = await file.text();
  const candidate = generateCandidateFromText(file, text);
  return addCandidate({ ...candidate, isSaved: true, interviewStage: "Screening", status: "New" });
}
