import { config } from "./config.js";
import { attachCoverLetters } from "./coverLetter.js";
import { sendDigest } from "./email.js";
import { filterAndRank } from "./filter.js";
import { collectJobs } from "./sources/registry.js";
import { loadSeen, saveSeen } from "./state.js";
import { sendTelegram } from "./telegram.js";
import { triageJobs } from "./triage.js";

export interface RunOptions {
  /** Collect + filter + print only — no IA, no e-mail/Telegram, no state write. */
  dryRun?: boolean;
}

/** The full monitor run: collect → filter/rank → triage → cover letters → notify → persist. */
export async function runPipeline(opts: RunOptions = {}): Promise<void> {
  const dryRun = opts.dryRun ?? config.dryRun;
  console.log(`[vaga-radar] início ${new Date().toISOString()}${dryRun ? " (DRY_RUN)" : ""}`);

  const allJobs = await collectJobs();
  console.log(`[vaga-radar] ${allJobs.length} vagas coletadas`);

  const seen = await loadSeen();
  const matched = filterAndRank(allJobs).filter((job) => !seen.has(job.id));
  console.log(`[vaga-radar] ${matched.length} novas compatíveis`);

  if (matched.length === 0) {
    console.log("[vaga-radar] nada novo. Fim.");
    return;
  }

  if (dryRun) {
    for (const job of matched) {
      console.log(`  • [${job.seniority}] ${job.title} — ${job.company} (${job.source}) score=${job.score}`);
    }
    console.log("[vaga-radar] DRY_RUN: sem IA, sem e-mail, sem gravar estado.");
    return;
  }

  // AI triage scores fit + drops duplicates; falls back to heuristic order on failure.
  const ranked = await triageJobs(matched);
  console.log(`[vaga-radar] ${ranked.length} após triagem por IA`);

  await attachCoverLetters(ranked);
  const telegram = sendTelegram(ranked); // best-effort, swallows its own errors
  await sendDigest(ranked); // throws on failure → seen stays unsaved so we retry
  await telegram;
  console.log(`[vaga-radar] e-mail enviado para ${config.notifyTo}`);

  // Mark everything that passed the filter as seen — even jobs triage dropped — so we
  // don't re-collect and re-pay to triage the same postings on the next run.
  for (const job of matched) seen.add(job.id);
  await saveSeen(seen);
  console.log("[vaga-radar] estado atualizado. Fim.");
}

/**
 * Generates and prints cover letters for the top matched jobs, ignoring the seen set.
 * No e-mail, no Telegram, no state write — a safe way to test letter generation.
 */
export async function previewLetters(limit = 3): Promise<void> {
  const all = await collectJobs();
  const matched = filterAndRank(all);
  const top = matched.slice(0, limit);
  console.log(
    `[preview] ${matched.length} compatíveis — gerando carta para as ${top.length} melhores (sem e-mail/estado).`,
  );

  await attachCoverLetters(top);

  for (const job of top) {
    console.log("\n" + "─".repeat(72));
    console.log(`▸ ${job.title} — ${job.company}  [${job.seniority}/${job.modality}] (${job.source})`);
    console.log(job.url + "\n");
    console.log(job.coverLetter ?? "(carta não gerada — confira o provedor de IA)");
  }
  console.log("\n" + "─".repeat(72));
}
