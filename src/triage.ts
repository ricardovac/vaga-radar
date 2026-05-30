import { config, profile } from "./config.js";
import { getLlm } from "./llm.js";
import type { MatchedJob } from "./types.js";

const SYSTEM_PROMPT = `Você é um assistente que avalia o quão bem cada vaga combina com o candidato abaixo e remove duplicatas.

PERFIL DO CANDIDATO:
${profile}

PREFERÊNCIAS:
- Modalidade: remoto (preferido) ou híbrido; nunca presencial puro.
- Senioridade: pleno (preferido), depois júnior; sênior tem prioridade menor; sem estágio/trainee.
- Stack-alvo: TypeScript, React, Vue, Node, NestJS, Go, Java/Spring, PHP/Laravel, GraphQL, SQL, AI-assisted dev.
- NÃO é dev mobile, QA, dados, design ou infra pura — pontue baixo essas vagas.
- Valorize vagas que citam faixa salarial.

TAREFA: para cada vaga recebida, devolva um "fitScore" de 0 a 100 (quão boa é para o candidato), uma "reason" curta (≤12 palavras, em português) e, se a vaga for claramente a MESMA (mesmo cargo na mesma empresa) que outra da lista, "duplicateOf" com o id da outra (a de maior fit fica como canônica). Caso não seja duplicata, omita "duplicateOf" ou use null.

RESPONDA APENAS com um array JSON, sem texto antes ou depois: [{"id": "...", "fitScore": 0-100, "reason": "...", "duplicateOf": "..."|null}]`;

interface TriageResult {
  id: string;
  fitScore: number;
  reason?: string;
  duplicateOf?: string | null;
}

function parseResults(raw: string): TriageResult[] | null {
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (r): r is TriageResult =>
        typeof r === "object" && r !== null && typeof (r as TriageResult).id === "string",
    );
  } catch {
    return null;
  }
}

async function scoreJobs(jobs: MatchedJob[]): Promise<Map<string, TriageResult>> {
  const compact = jobs.map((j) => ({
    id: j.id,
    title: j.title,
    company: j.company,
    source: j.source,
    modality: j.modality,
    seniority: j.seniority,
    snippet: j.text.slice(0, 400),
  }));

  const text = await getLlm()!.complete({
    system: SYSTEM_PROMPT,
    user: `VAGAS:\n${JSON.stringify(compact)}`,
    maxTokens: 2000,
    cheap: true,
  });

  const results = parseResults(text);
  const byId = new Map<string, TriageResult>();
  for (const r of results ?? []) byId.set(r.id, r);
  return byId;
}

/**
 * Scores the top `triageMaxInput` jobs for fit, drops cross-source duplicates and
 * low-fit roles, and re-sorts by fit. Jobs beyond the cap keep their heuristic order
 * and are appended. On missing key or any API error it returns the input unchanged,
 * so a triage failure never blocks the run.
 */
export async function triageJobs(jobs: MatchedJob[]): Promise<MatchedJob[]> {
  if (!getLlm() || jobs.length === 0) return jobs;

  const head = jobs.slice(0, config.triageMaxInput);
  const tail = jobs.slice(config.triageMaxInput);

  let byId: Map<string, TriageResult>;
  try {
    byId = await scoreJobs(head);
  } catch (err) {
    console.warn("[triage] falha, mantendo ordem heurística:", (err as Error).message);
    return jobs;
  }
  if (byId.size === 0) return jobs;

  const kept: MatchedJob[] = [];
  for (const job of head) {
    const r = byId.get(job.id);
    if (r) {
      if (r.duplicateOf && r.duplicateOf !== job.id) continue; // drop the duplicate copy
      if (typeof r.fitScore === "number" && r.fitScore < config.triageMinScore) continue;
      job.fitScore = r.fitScore;
      job.fitReason = r.reason;
    }
    kept.push(job);
  }

  kept.sort((a, b) => (b.fitScore ?? config.triageMinScore) - (a.fitScore ?? config.triageMinScore));
  return [...kept, ...tail];
}
