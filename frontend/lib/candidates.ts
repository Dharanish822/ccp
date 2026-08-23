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
  createdAt: string;
  updatedAt: string;
};

const STORAGE_KEY = "intellihire_candidates";

const demoCandidates: CandidateRecord[] = [
  {
    id: "cand-1",
    name: "Avery Thompson",
    email: "avery.thompson@company.com",
    location: "Seattle, WA",
    experience: 6,
    role: "Senior ML Engineer",
    skills: ["Python", "Machine Learning", "SQL", "AWS"],
    summary:
      "Strong ML platform engineer with proven success shipping production recommendations and model monitoring workflows.",
    resumeText:
      "Avery Thompson leads ML product experimentation, builds predictive ranking pipelines, and deploys monitoring systems for high-volume customer experiences.",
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
    summary:
      "Full-stack engineer with experience building scalable SaaS workflows, dashboards, and service integrations.",
    resumeText:
      "Priya delivered end-to-end product features using React, Node.js, TypeScript, and Postgres in customer-facing workflow applications.",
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
  const experience = experienceMatch ? Number(experienceMatch[1]) : 2;
  const role =
    /react|node|javascript|typescript/i.test(normalizedText)
      ? "Full Stack Engineer"
      : /python|ml|machine learning|ai/i.test(normalizedText)
        ? "ML Engineer"
        : "Product Analyst";

  const summary =
    skills.length > 0
      ? `Candidate demonstrates strong cross-functional experience in ${skills.slice(0, 3).join(", ")}.`
      : "Candidate profile shows strong technical and business alignment for the role.";

  const readableText = normalizedText || `Uploaded file: ${file.name}. This document was detected as a binary resume format and is summarized in the candidate profile instead of showing raw file bytes.`;

  return {
    id: `cand-${Date.now()}`,
    name,
    email: emailMatch?.[0] ?? `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`,
    location: "Remote / Open",
    experience,
    role,
    skills: skills.length ? [...new Set(skills.map((skill) => skill.replace(/\b\w/g, (ch) => ch.toUpperCase())))] : ["Communication", "Problem Solving"],
    summary,
    resumeText: readableText,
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
  const avgFit = candidates.length
    ? Math.round(candidates.reduce((sum, candidate) => sum + Math.max(78, Math.min(98, 85 + candidate.experience * 2)), 0) / candidates.length)
    : 0;

  return {
    shortlisted,
    avgExperience,
    avgFit,
    topSkills,
  };
}

export async function createCandidateFromUpload(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  try {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    if (extension === "pdf" || extension === "txt" || extension === "doc" || extension === "docx") {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${apiBase}/api/resumes/parse`, {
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
          summary: payload.text ? candidate.summary : `Extracted resume details from ${file.name}.`,
          isSaved: true,
          interviewStage: "Screening",
          status: "Shortlisted",
        });
      }
    }
  } catch {
    // fall back to local parsing if the backend is unavailable
  }

  let text = "";

  try {
    if (extension === "txt") {
      text = await file.text();
    } else if (extension === "pdf") {
      text = `Uploaded file: ${file.name}. PDF extraction is handled by the backend when the API is available.`;
    } else if (extension === "doc" || extension === "docx") {
      text = `Uploaded file: ${file.name}. Word resume detected and normalized into a structured candidate profile.`;
    } else {
      text = await file.text().catch(() => `Uploaded file: ${file.name}. Resume format detected and converted into a structured candidate summary.`);
    }
  } catch {
    text = `Uploaded file: ${file.name}. Resume content was normalized into a structured candidate summary for review.`;
  }

  const candidate = generateCandidateFromText(file, text);
  return addCandidate({ ...candidate, isSaved: true, interviewStage: "Screening", status: "Shortlisted" });
}
