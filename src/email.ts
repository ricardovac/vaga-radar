import nodemailer from "nodemailer";
import { config } from "./config.js";
import type { MatchedJob, Seniority } from "./types.js";
import { htmlEscape } from "./util.js";

const seniorityLabel: Record<Seniority, string> = {
  pleno: "Pleno",
  junior: "Júnior",
  senior: "Sênior",
  unknown: "—",
};

export async function sendDigest(jobs: MatchedJob[]): Promise<void> {
  if (jobs.length === 0) return;

  if (!config.gmailUser || !config.gmailAppPassword) {
    throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD não configurados.");
  }
  if (!config.notifyTo) {
    throw new Error("Sem destinatário: configure NOTIFY_TO (um e-mail) ou GMAIL_USER.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: config.gmailUser, pass: config.gmailAppPassword },
  });

  const subject = `🎯 ${jobs.length} nova(s) vaga(s) compatível(eis)`;
  await transporter.sendMail({
    from: config.gmailUser,
    to: config.notifyTo,
    subject,
    html: renderHtml(jobs),
  });
}

function renderHtml(jobs: MatchedJob[]): string {
  const cards = jobs.map(renderCard).join("\n");
  return `<!doctype html><html><body style="font-family:system-ui,Segoe UI,Arial,sans-serif;background:#f4f4f5;margin:0;padding:24px;color:#18181b">
  <div style="max-width:680px;margin:0 auto">
    <h1 style="font-size:20px;margin:0 0 16px">${jobs.length} vaga(s) nova(s) pra você</h1>
    <p style="font-size:13px;color:#52525b;margin:0 0 20px">Ordenadas por compatibilidade (pleno e júnior primeiro; vagas que citam salário em destaque). Revise a carta e candidate-se você mesmo.</p>
    ${cards}
    <p style="font-size:12px;color:#a1a1aa;margin-top:24px">vaga-radar · ToS-safe: o bot só te avisa, não envia candidaturas automaticamente.</p>
  </div></body></html>`;
}

function renderCard(job: MatchedJob): string {
  const tags = job.matchedKeywords.slice(0, 8).map(badge).join(" ");
  const salary = job.hasSalaryInfo
    ? `<span style="background:#dcfce7;color:#166534;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600">💰 cita salário</span>`
    : "";
  const fit =
    job.fitScore != null
      ? `<span title="${htmlEscape(job.fitReason ?? "")}" style="background:#fef3c7;color:#92400e;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600">fit ${job.fitScore}</span>`
      : "";
  const letter = job.coverLetter
    ? `<details style="margin-top:12px"><summary style="cursor:pointer;font-size:13px;font-weight:600;color:#4338ca">Ver carta de apresentação</summary>
       <pre style="white-space:pre-wrap;font-family:inherit;font-size:13px;background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;padding:12px;margin-top:8px;color:#27272a">${htmlEscape(job.coverLetter)}</pre></details>`
    : `<p style="font-size:12px;color:#a1a1aa;margin-top:8px">(carta não gerada — limite por execução atingido ou erro na API)</p>`;

  return `<div style="background:#fff;border:1px solid #e4e4e7;border-radius:12px;padding:16px;margin-bottom:14px">
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
      <span style="background:#eef2ff;color:#3730a3;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600">${seniorityLabel[job.seniority]}</span>
      <span style="background:#f4f4f5;color:#3f3f46;padding:2px 8px;border-radius:12px;font-size:11px">${htmlEscape(job.modality)}</span>
      ${fit}
      ${salary}
      <span style="font-size:11px;color:#a1a1aa">${htmlEscape(job.source)}</span>
    </div>
    <a href="${encodeURI(job.url)}" style="font-size:16px;font-weight:700;color:#1d4ed8;text-decoration:none">${htmlEscape(job.title)}</a>
    <div style="font-size:13px;color:#52525b;margin-top:2px">${htmlEscape(job.company)}</div>
    <div style="margin-top:8px">${tags}</div>
    ${letter}
  </div>`;
}

function badge(keyword: string): string {
  return `<span style="background:#f4f4f5;color:#3f3f46;padding:2px 7px;border-radius:10px;font-size:11px">${htmlEscape(keyword)}</span>`;
}
