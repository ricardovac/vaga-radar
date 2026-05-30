import type { Job } from "../types.js";
import { clip, detectLanguage } from "../util.js";

/** RemoteOK lists every category; keep only roles whose title reads as engineering. */
function looksLikeDevRole(position: string): boolean {
  return /\b(developer|engineer|programmer|front[\s-]?end|back[\s-]?end|full[\s-]?stack|software|sre|devops|desenvolvedor|programador|engenheir)/i.test(
    position,
  );
}

interface RemoteOkEntry {
  id?: string | number;
  slug?: string;
  position?: string;
  company?: string;
  description?: string;
  tags?: string[];
  url?: string;
  date?: string;
  legal?: string;
}

/** RemoteOK public API. Global remote roles — relevant since Ricardo works remote. */
export async function fetchRemoteOk(): Promise<Job[]> {
  try {
    const res = await fetch("https://remoteok.com/api", {
      headers: { "User-Agent": "vaga-radar", Accept: "application/json" },
    });
    if (!res.ok) {
      console.warn(`[remoteok] respondeu ${res.status}`);
      return [];
    }
    const data = (await res.json()) as RemoteOkEntry[];

    return data
      .filter((e) => e && !e.legal && e.id && e.position && looksLikeDevRole(e.position))
      .map((e) => {
        const tags = (e.tags ?? []).join(" ");
        // Match on title + tags only. RemoteOK lists non-dev roles too, and their
        // descriptions often name a tech stack — including the description would
        // surface marketing/recruiter roles at tech companies as false positives.
        const text = `${e.position}\n${tags}`;
        return {
          id: `remoteok:${e.id}`,
          source: "remoteok",
          title: e.position ?? "—",
          company: e.company ?? "—",
          url: e.url ?? `https://remoteok.com/remote-jobs/${e.slug ?? ""}`,
          text: clip(text),
          modality: "remote",
          language: detectLanguage(text, "en"),
          postedAt: e.date,
        } satisfies Job;
      });
  } catch (err) {
    console.warn("[remoteok] falha:", (err as Error).message);
    return [];
  }
}
