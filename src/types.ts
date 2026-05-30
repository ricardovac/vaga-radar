export type Modality = "remote" | "hybrid" | "onsite" | "unknown";

export type Seniority = "junior" | "pleno" | "senior" | "unknown";

export interface Job {
  /** Stable dedup key, e.g. "github:frontendbr/vagas#1234". */
  id: string;
  source: string;
  title: string;
  company: string;
  url: string;
  /** Free text used for keyword matching (title + body/tags). */
  text: string;
  modality: Modality;
  /** Best-effort language of the posting, used to pick the cover-letter language. */
  language: "pt" | "en";
  postedAt?: string;
}

/** A job source plugged into the collection pipeline. Register new ones in sources/registry.ts. */
export interface Source {
  name: string;
  fetch: () => Promise<Job[]>;
}

export interface MatchedJob extends Job {
  matchedKeywords: string[];
  seniority: Seniority;
  /** Posting mentions a salary/pay range. */
  hasSalaryInfo: boolean;
  /** Higher = better fit given Ricardo's preferences (pleno > junior, salary boost). */
  score: number;
  /** AI triage fit (0-100). Set by triageJobs; undefined if triage was skipped. */
  fitScore?: number;
  /** Short reason for the fit score, surfaced in notifications. */
  fitReason?: string;
  coverLetter?: string;
}
