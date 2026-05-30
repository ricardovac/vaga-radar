import { workableCompanies } from "../config.js";
import type { Job } from "../types.js";
import { clip, detectLanguage, detectModality, htmlToText, sleep } from "../util.js";

export interface WorkableJob {
  id?: string | number;
  shortcode?: string;
  title?: string;
  url?: string;
  application_url?: string;
  telecommuting?: boolean;
  city?: string;
  state?: string;
  country?: string;
  employment_type?: string;
  description?: string;
  created_at?: string;
}

function where(j: WorkableJob): string {
  return [j.city, j.state, j.country].filter(Boolean).join("/");
}

/** Maps a Workable widget job to our Job shape. Returns null without an id. Pure → testable. */
export function mapWorkableJob(sub: string, company: string, j: WorkableJob): Job | null {
  const id = j.shortcode ?? j.id;
  if (id == null) return null;
  const loc = where(j);
  const text = `${j.title ?? ""}\n${loc}\n${htmlToText(j.description ?? "")}`;
  return {
    id: `workable:${sub}:${id}`,
    source: `workable/${sub}`,
    title: j.title ?? "—",
    company: company || sub,
    url: j.url ?? j.application_url ?? `https://${sub}.workable.com`,
    text: clip(text),
    modality: j.telecommuting ? "remote" : detectModality(`${loc} ${j.title ?? ""}`),
    language: detectLanguage(text, "pt"),
    postedAt: j.created_at,
  };
}

/** Workable public widget API — read-only, no login. One request per account subdomain. */
export async function fetchWorkable(): Promise<Job[]> {
  const jobs: Job[] = [];
  for (const sub of workableCompanies) {
    try {
      const res = await fetch(
        `https://apply.workable.com/api/v1/widget/accounts/${sub}?details=true`,
        { headers: { "User-Agent": "vaga-radar", Accept: "application/json" } },
      );
      if (!res.ok) {
        console.warn(`[workable] ${sub} respondeu ${res.status}`);
        await sleep(800);
        continue;
      }
      const payload = (await res.json()) as { name?: string; jobs?: WorkableJob[] };
      for (const j of payload.jobs ?? []) {
        const job = mapWorkableJob(sub, payload.name ?? sub, j);
        if (job) jobs.push(job);
      }
    } catch (err) {
      console.warn(`[workable] falha em ${sub}:`, (err as Error).message);
    }
    await sleep(800);
  }
  return jobs;
}
