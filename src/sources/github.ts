import { config, githubVagaRepos } from "../config.js";
import type { Job } from "../types.js";
import { clip, detectLanguage, detectModality } from "../util.js";

interface GithubIssue {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  created_at: string;
  pull_request?: unknown;
}

/** Pulls recent open issues from BR job repos. GitHub's REST API is official + free. */
export async function fetchGithubVagas(): Promise<Job[]> {
  const jobs: Job[] = [];

  for (const repo of githubVagaRepos) {
    const url = `https://api.github.com/repos/${repo}/issues?state=open&sort=created&direction=desc&per_page=40`;
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "vaga-radar",
    };
    if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;

    try {
      const res = await fetch(url, { headers });
      if (!res.ok) {
        console.warn(`[github] ${repo} respondeu ${res.status}`);
        continue;
      }
      const issues = (await res.json()) as GithubIssue[];

      for (const issue of issues) {
        if (issue.pull_request) continue;
        const body = issue.body ?? "";
        const text = `${issue.title}\n${body}`;
        jobs.push({
          id: `github:${repo}#${issue.number}`,
          source: `github/${repo}`,
          title: issue.title,
          company: extractCompany(issue.title),
          url: issue.html_url,
          text: clip(text),
          modality: detectModality(text),
          language: detectLanguage(text, "pt"),
          postedAt: issue.created_at,
        });
      }
    } catch (err) {
      console.warn(`[github] falha ao buscar ${repo}:`, (err as Error).message);
    }
  }

  return jobs;
}

/** Titles often look like "[REMOTO] Empresa | Vaga ..." — grab a plausible company token. */
export function extractCompany(title: string): string {
  const withoutTags = title.replace(/\[[^\]]*\]/g, "").trim();
  const firstSegment = withoutTags.split(/[|\-–—:]/)[0]?.trim();
  return firstSegment && firstSegment.length > 1 ? firstSegment : withoutTags || "—";
}
