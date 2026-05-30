import { config } from "./config.js";
import type { MatchedJob } from "./types.js";
import { htmlEscape } from "./util.js";

/** POST a Telegram HTML message to the configured chat. Returns false (no throw) if unconfigured or failed. */
async function postMessage(text: string): Promise<boolean> {
  if (!config.telegramBotToken || !config.telegramChatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.telegramChatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) {
      console.warn(`[telegram] respondeu ${res.status}: ${await res.text()}`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn("[telegram] falha:", (err as Error).message);
    return false;
  }
}

/** Telegram HTML mode only needs &, <, > escaped — htmlEscape also does ", which is harmless. */
function line(job: MatchedJob): string {
  const fit = job.fitScore != null ? ` · fit ${job.fitScore}` : "";
  const salary = job.hasSalaryInfo ? " 💰" : "";
  return `• <a href="${encodeURI(job.url)}">${htmlEscape(job.title)}</a>\n  <i>${htmlEscape(job.company)}</i> · ${htmlEscape(job.source)}${fit}${salary}`;
}

/**
 * Instant self-notification to the user's own Telegram chat. Optional: if the bot
 * token / chat id aren't set, it silently no-ops (e-mail stays the primary channel).
 */
export async function sendTelegram(jobs: MatchedJob[]): Promise<void> {
  if (jobs.length === 0) return;
  const top = jobs.slice(0, 10);
  const more = jobs.length > top.length ? `\n\n…e mais ${jobs.length - top.length} no e-mail.` : "";
  const text = `🎯 <b>${jobs.length} nova(s) vaga(s) compatível(eis)</b>\n\n${top.map(line).join("\n")}${more}`;
  await postMessage(text);
}

/** Send a one-off test message — used by `vaga-radar notify:test` to check the setup. */
export async function sendTestMessage(): Promise<boolean> {
  return postMessage("✅ <b>vaga-radar</b>: teste de notificação no Telegram.");
}
