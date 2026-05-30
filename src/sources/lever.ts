import { leverCompanies } from "../config.js";
import type { Job, Modality } from "../types.js";
import { clip, detectLanguage, detectModality, sleep } from "../util.js";

export interface LeverPosting {
  id?: string;
  text?: string;
  hostedUrl?: string;
  applyUrl?: string;
  workplaceType?: string;
  categories?: { location?: string; team?: string; commitment?: string };
  descriptionPlain?: string;
  createdAt?: number;
}

function mapModality(p: LeverPosting): Modality {
  const w = (p.workplaceType ?? "").toLowerCase();
  if (w.includes("remote")) return "remote";
  if (w.includes("hybrid")) return "hybrid";
  if (w.includes("on-site") || w.includes("onsite")) return "onsite";
  return detectModality(`${p.categories?.location ?? ""} ${p.text ?? ""}`);
}

/** Maps a Lever posting to our Job shape. Returns null without an id. Pure → testable. */
export function mapLeverPosting(company: string, p: LeverPosting): Job | null {
  if (!p.id) return null;
  const text = `${p.text ?? ""}\n${p.categories?.location ?? ""}\n${p.descriptionPlain ?? ""}`;
  return {
    id: `lever:${company}:${p.id}`,
    source: `lever/${company}`,
    title: p.text ?? "—",
    company,
    url: p.hostedUrl ?? p.applyUrl ?? `https://jobs.lever.co/${company}`,
    text: clip(text),
    modality: mapModality(p),
    language: detectLanguage(text, "pt"),
    postedAt: p.createdAt ? new Date(p.createdAt).toISOString() : undefined,
  };
}

/** Lever public postings API — read-only, no login. One request per company slug. */
export async function fetchLever(): Promise<Job[]> {
  const jobs: Job[] = [];
  for (const company of leverCompanies) {
    try {
      const res = await fetch(`https://api.lever.co/v0/postings/${company}?mode=json`, {
        headers: { "User-Agent": "vaga-radar", Accept: "application/json" },
      });
      if (!res.ok) {
        console.warn(`[lever] ${company} respondeu ${res.status}`);
        await sleep(800);
        continue;
      }
      for (const p of (await res.json()) as LeverPosting[]) {
        const job = mapLeverPosting(company, p);
        if (job) jobs.push(job);
      }
    } catch (err) {
      console.warn(`[lever] falha em ${company}:`, (err as Error).message);
    }
    await sleep(800);
  }
  return jobs;
}
