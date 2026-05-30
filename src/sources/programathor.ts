import type { Job } from "../types.js";
import { clip, decodeXmlEntities, detectLanguage, detectModality } from "../util.js";

const FEED_URL = "https://programathor.com.br/jobs.rss";

/** Pull the inner text of the first <tag> in a chunk, unwrapping CDATA and decoding entities. */
function tag(item: string, name: string): string {
  const m = item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  if (!m) return "";
  const raw = m[1]!.replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/i, "$1");
  return decodeXmlEntities(raw).trim();
}

/**
 * Parse Programathor's public RSS into Jobs. Pure → testable.
 * Items look like: title "Vaga: <role> #Sênior #Back-End", a description blurb,
 * a pubDate (RFC822) and a link "/jobs/<id>-<slug>". The #hashtags in the title
 * carry seniority/area, which our stack + seniority matchers already understand.
 */
export function parseProgramathorRss(xml: string): Job[] {
  const jobs: Job[] = [];
  for (const block of xml.match(/<item>[\s\S]*?<\/item>/gi) ?? []) {
    const rawTitle = tag(block, "title");
    const description = tag(block, "description");
    const link = tag(block, "link");
    if (!rawTitle || !link) continue;

    const idMatch = link.match(/\/jobs\/(\d+)/);
    if (!idMatch) continue;

    const title = rawTitle.replace(/^vaga:\s*/i, "").trim();
    const text = `${rawTitle}\n${description}`;
    jobs.push({
      id: `programathor:${idMatch[1]}`,
      source: "programathor",
      title,
      company: "—",
      url: link,
      text: clip(text),
      modality: detectModality(text),
      language: detectLanguage(text, "pt"),
      postedAt: tag(block, "pubDate") || undefined,
    });
  }
  return jobs;
}

/** ProgramaThor public RSS feed — BR dev jobs, read-only, no login. */
export async function fetchProgramathor(): Promise<Job[]> {
  try {
    const res = await fetch(FEED_URL, {
      headers: { "User-Agent": "vaga-radar", Accept: "application/rss+xml, application/xml" },
    });
    if (!res.ok) {
      console.warn(`[programathor] respondeu ${res.status}`);
      return [];
    }
    return parseProgramathorRss(await res.text());
  } catch (err) {
    console.warn("[programathor] falha:", (err as Error).message);
    return [];
  }
}
