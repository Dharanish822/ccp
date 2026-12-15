export type BiasFlag = { category: string; phrase: string; why: string; suggestion: string };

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
  job_description_bias: { inclusivity_score: number; risk: "low" | "medium" | "high" | "unknown"; flags: BiasFlag[] };
};

export type MatchInput = {
  file: File;
  jobDescription: string;
  requiredSkills?: string;
  preferredSkills?: string;
  minimumYears?: number;
};

export async function matchResume(input: MatchInput): Promise<MatchResult> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const form = new FormData();
  form.append("file", input.file);
  form.append("job_description", input.jobDescription);
  if (input.requiredSkills?.trim()) form.append("required_skills", input.requiredSkills);
  if (input.preferredSkills?.trim()) form.append("preferred_skills", input.preferredSkills);
  form.append("minimum_years", String(input.minimumYears ?? 0));

  const response = await fetch(`${apiBase}/api/resumes/match`, { method: "POST", body: form });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail && typeof body.detail === "string" ? body.detail : `Match failed (${response.status})`);
  }
  return response.json();
}
