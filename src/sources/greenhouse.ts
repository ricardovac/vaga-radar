import { greenhouseCompanies } from "../config.js";
import type { Job } from "../types.js";
import { clip, detectLanguage, detectModality, htmlToText } from "../util.js";

export interface GreenhouseJob {
  id?: number | string;
  title?: string;
  absolute_url?: string;
  location?: { name?: string };
  content?: string;
  updated_at?: string;
}

/** Maps a Greenhouse job to our Job shape. Returns null without an id. Pure → testable. */
export function mapGreenhouseJob(token: string, j: GreenhouseJob): Job | null {
  if (j.id == null) return null;
  const where = j.location?.name ?? "";
  const text = `${j.title ?? ""}\n${where}\n${htmlToText(j.content ?? "")}`;
  return {
    id: `greenhouse:${token}:${j.id}`,
    source: `greenhouse/${token}`,
    title: j.title ?? "—",
    company: token,
    url: j.absolute_url ?? `https://boards.greenhouse.io/${token}`,
    text: clip(text),
    modality: detectModality(`${where} ${j.title ?? ""}`),
    language: detectLanguage(text, "pt"),
    postedAt: j.updated_at,
  };
}

/** Greenhouse public board API — read-only, no login. One request per board token. */
export async function fetchGreenhouse(): Promise<Job[]> {
  const jobs: Job[] = [];
  for (const token of greenhouseCompanies) {
    try {
      const res = await fetch(
        `https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=true`,
        { headers: { "User-Agent": "vaga-radar", Accept: "application/json" } },
      );
      if (!res.ok) {
        console.warn(`[greenhouse] ${token} respondeu ${res.status}`);
        continue;
      }
      const payload = (await res.json()) as { jobs?: GreenhouseJob[] };
      for (const j of payload.jobs ?? []) {
        const job = mapGreenhouseJob(token, j);
        if (job) jobs.push(job);
      }
    } catch (err) {
      console.warn(`[greenhouse] falha em ${token}:`, (err as Error).message);
    }
  }
  return jobs;
}
