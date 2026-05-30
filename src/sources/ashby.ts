import { ashbyCompanies } from "../config.js";
import type { Job } from "../types.js";
import { clip, detectLanguage, detectModality, sleep } from "../util.js";

export interface AshbyJob {
  id?: string;
  title?: string;
  location?: string;
  isRemote?: boolean;
  employmentType?: string;
  descriptionPlain?: string;
  jobUrl?: string;
  applyUrl?: string;
  publishedAt?: string;
  updatedAt?: string;
}

/** Maps an Ashby job to our Job shape. Returns null without an id. Pure → testable. */
export function mapAshbyJob(name: string, j: AshbyJob): Job | null {
  if (!j.id) return null;
  const text = `${j.title ?? ""}\n${j.location ?? ""}\n${j.descriptionPlain ?? ""}`;
  return {
    id: `ashby:${name}:${j.id}`,
    source: `ashby/${name}`,
    title: j.title ?? "—",
    company: name,
    url: j.jobUrl ?? j.applyUrl ?? `https://jobs.ashbyhq.com/${name}`,
    text: clip(text),
    modality: j.isRemote ? "remote" : detectModality(`${j.location ?? ""} ${j.title ?? ""}`),
    language: detectLanguage(text, "pt"),
    postedAt: j.publishedAt ?? j.updatedAt,
  };
}

/** Ashby public job board API — read-only, no login. One request per board name. */
export async function fetchAshby(): Promise<Job[]> {
  const jobs: Job[] = [];
  for (const name of ashbyCompanies) {
    try {
      const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${name}`, {
        headers: { "User-Agent": "vaga-radar", Accept: "application/json" },
      });
      if (!res.ok) {
        console.warn(`[ashby] ${name} respondeu ${res.status}`);
        await sleep(800);
        continue;
      }
      const payload = (await res.json()) as { jobs?: AshbyJob[] };
      for (const j of payload.jobs ?? []) {
        const job = mapAshbyJob(name, j);
        if (job) jobs.push(job);
      }
    } catch (err) {
      console.warn(`[ashby] falha em ${name}:`, (err as Error).message);
    }
    await sleep(800);
  }
  return jobs;
}
