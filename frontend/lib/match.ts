import { API_BASE } from "./api";

export type BiasFlag = { category: string; phrase: string; why: string; suggestion: string };

export type BiasReport = {
  inclusivity_score: number;
  risk: "low" | "medium" | "high" | "unknown";
  flags: BiasFlag[];
  categories: Record<string, number>;
};

export type MatchResult = {
  candidate: { name: string; experience_years: number; skills: string[]; text: string };
  job: { required_skills: string[]; preferred_skills: string[]; skills_inferred: boolean };
  overall_score: number;
  recommendation: string;
  breakdown: Record<string, number>;
  matched_skills: string[];
  missing_skills: string[];
  evidence: Record<string, string[]>;
  uplift: { skill: string; points: number; new_score: number; new_recommendation: string }[];
  blind_review: { text: string; redaction_counts: Record<string, number>; total_redactions: number };
  job_description_bias: BiasReport;
};

export type MatchInput = {
  file: File;
  jobDescription: string;
  requiredSkills?: string;
  preferredSkills?: string;
  minimumYears?: number;
};

export async function matchResume(input: MatchInput): Promise<MatchResult> {
  const form = new FormData();
  form.append("file", input.file);
  form.append("job_description", input.jobDescription);
  if (input.requiredSkills?.trim()) form.append("required_skills", input.requiredSkills);
  if (input.preferredSkills?.trim()) form.append("preferred_skills", input.preferredSkills);
  form.append("minimum_years", String(input.minimumYears ?? 0));

  const response = await fetch(`${API_BASE}/api/resumes/match`, { method: "POST", body: form });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail && typeof body.detail === "string" ? body.detail : `Match failed (${response.status})`);
  }
  return response.json();
}

export async function checkJobDescription(text: string): Promise<BiasReport> {
  const response = await fetch(`${API_BASE}/api/fairness/job-description`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    throw new Error(response.status === 422 ? "Paste a job description (up to 20,000 characters)." : `Scan failed (${response.status})`);
  }
  return response.json();
}
