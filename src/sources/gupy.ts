import { gupyTerms } from "../config.js";
import type { Job, Modality } from "../types.js";
import { clip, detectModality } from "../util.js";

export interface GupyJob {
  id?: number | string;
  name?: string;
  careerPageName?: string;
  careerPageUrl?: string;
  jobUrl?: string;
  workplaceType?: string;
  isRemoteWork?: boolean;
  city?: string;
  state?: string;
  publishedDate?: string;
  description?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Maps a Gupy API job to our Job shape. Returns null if it lacks an id. Pure → testable. */
export function mapGupyJob(j: GupyJob): Job | null {
  if (j.id == null) return null;
  const where = [j.city, j.state].filter(Boolean).join("/");
  const text = `${j.name ?? ""}\n${j.workplaceType ?? ""} ${where}\n${j.description ?? ""}`;
  return {
    id: `gupy:${j.id}`,
    source: "gupy",
    title: j.name ?? "—",
    company: j.careerPageName ?? "—",
    url: j.jobUrl ?? j.careerPageUrl ?? "https://portal.gupy.io",
    text: clip(text),
    modality: mapModality(j),
    language: "pt",
    postedAt: j.publishedDate,
  };
}

/**
 * Gupy's public portal search API — read-only, no login, no scraping of logged-in
 * HTML. We query politely (rate-limited, normal User-Agent) and never auto-submit.
 */
export async function fetchGupy(): Promise<Job[]> {
  const seen = new Set<string>();
  const jobs: Job[] = [];

  for (const term of gupyTerms) {
    const url = `https://portal.api.gupy.io/api/v1/jobs?jobName=${encodeURIComponent(term)}&offset=0&limit=20`;
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "vaga-radar", Accept: "application/json" },
      });
      if (!res.ok) {
        console.warn(`[gupy] termo "${term}" respondeu ${res.status}`);
        await sleep(1500);
        continue;
      }
      const payload = (await res.json()) as { data?: GupyJob[] };
      for (const raw of payload.data ?? []) {
        const job = mapGupyJob(raw);
        if (!job || seen.has(job.id)) continue;
        seen.add(job.id);
        jobs.push(job);
      }
    } catch (err) {
      console.warn(`[gupy] falha no termo "${term}":`, (err as Error).message);
    }
    await sleep(1500); // be polite to the public API
  }

  return jobs;
}

function mapModality(j: GupyJob): Modality {
  if (j.isRemoteWork) return "remote";
  const w = (j.workplaceType ?? "").toLowerCase();
  if (w.includes("remote") || w.includes("remoto")) return "remote";
  if (w.includes("hybrid") || w.includes("hibrido")) return "hybrid";
  if (w.includes("on-site") || w.includes("onsite") || w.includes("presencial")) return "onsite";
  return detectModality(j.name ?? "");
}
