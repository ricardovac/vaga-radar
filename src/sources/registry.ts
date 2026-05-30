import type { Job, Source } from "../types.js";
import { fetchAshby } from "./ashby.js";
import { fetchGithubVagas } from "./github.js";
import { fetchGreenhouse } from "./greenhouse.js";
import { fetchGupy } from "./gupy.js";
import { fetchLever } from "./lever.js";
import { fetchProgramathor } from "./programathor.js";
import { fetchRemoteOk } from "./remoteok.js";
import { fetchWorkable } from "./workable.js";

/** Every job source. To add a source: implement fetch(), then add one line here. */
export const sources: Source[] = [
  { name: "github", fetch: fetchGithubVagas },
  { name: "gupy", fetch: fetchGupy },
  { name: "remoteok", fetch: fetchRemoteOk },
  { name: "programathor", fetch: fetchProgramathor },
  { name: "greenhouse", fetch: fetchGreenhouse },
  { name: "lever", fetch: fetchLever },
  { name: "ashby", fetch: fetchAshby },
  { name: "workable", fetch: fetchWorkable },
];

/** Runs every source concurrently; a failing source logs and contributes no jobs. */
export async function collectJobs(): Promise<Job[]> {
  const settled = await Promise.allSettled(sources.map((s) => s.fetch()));
  const jobs: Job[] = [];
  settled.forEach((result, i) => {
    const name = sources[i]?.name ?? "?";
    if (result.status === "fulfilled") {
      console.log(`[fonte ${name}] ${result.value.length} vagas`);
      jobs.push(...result.value);
    } else {
      console.warn(`[fonte ${name}] falhou:`, result.reason);
    }
  });
  return jobs;
}
