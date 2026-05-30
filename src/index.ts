#!/usr/bin/env -S npx tsx
import { parseArgs } from "node:util";
import { previewLetters, runPipeline } from "./pipeline.js";
import { collectJobs, sources } from "./sources/registry.js";
import { sendTestMessage } from "./telegram.js";

const HELP = `vaga-radar — monitor de vagas dev

Uso: vaga-radar <comando> [opções]

Comandos:
  run [--dry]    Coleta, filtra, faz triagem por IA, gera cartas e notifica.
                 --dry: só coleta e filtra (sem IA, e-mail ou gravação de estado).
  preview [--limit N]
                 Gera e imprime as cartas das N melhores vagas (padrão 3),
                 ignorando o estado — sem e-mail nem gravação. Ótimo pra testar.
  collect        Coleta de todas as fontes e mostra a contagem total.
  sources        Lista as fontes registradas.
  notify:test    Envia uma mensagem de teste no Telegram (checa a configuração).
  help           Mostra esta ajuda.
`;

const commands: Record<string, (rest: string[]) => Promise<void>> = {
  async run(rest) {
    const { values } = parseArgs({ args: rest, options: { dry: { type: "boolean" } } });
    await runPipeline({ dryRun: values.dry });
  },
  async preview(rest) {
    const { values } = parseArgs({ args: rest, options: { limit: { type: "string" } } });
    const limit = Number(values.limit ?? 3);
    await previewLetters(Number.isFinite(limit) && limit > 0 ? limit : 3);
  },
  async collect() {
    const jobs = await collectJobs();
    console.log(`Total: ${jobs.length} vagas de ${sources.length} fontes.`);
  },
  async sources() {
    console.log(sources.map((s) => `• ${s.name}`).join("\n"));
  },
  "notify:test": async () => {
    const ok = await sendTestMessage();
    console.log(
      ok
        ? "Mensagem de teste enviada."
        : "Telegram não configurado ou falhou — confira TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID.",
    );
  },
  async help() {
    console.log(HELP);
  },
};

async function main(): Promise<void> {
  const [command = "run", ...rest] = process.argv.slice(2);
  const handler = commands[command] ?? (command === "--help" || command === "-h" ? commands.help : undefined);
  if (!handler) {
    console.error(`Comando desconhecido: ${command}\n`);
    console.log(HELP);
    process.exitCode = 1;
    return;
  }
  await handler(rest);
}

main().catch((err) => {
  console.error("[vaga-radar] erro fatal:", err);
  process.exit(1);
});
