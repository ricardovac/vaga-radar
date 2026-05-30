import { config, profile } from "./config.js";
import { getLlm } from "./llm.js";
import type { MatchedJob } from "./types.js";

const SYSTEM_PROMPT = `Você escreve cartas de apresentação curtas e diretas para candidaturas a vagas de desenvolvimento de software, em nome do candidato abaixo.

PERFIL DO CANDIDATO:
${profile}

REGRAS:
- 3 a 4 parágrafos curtos, no máximo ~180 palavras.
- Conecte a experiência real do candidato aos requisitos da vaga. Não invente tecnologias ou experiências que não estão no perfil.
- Tom profissional, confiante e natural — nada de clichês vazios ("sou apaixonado por tecnologia").
- Não inclua cabeçalho, data, assinatura ou placeholders como [Nome]. Apenas o corpo da carta.
- Escreva em português se a vaga estiver em português, em inglês se estiver em inglês.
- Responda APENAS com o texto da carta, sem comentários antes ou depois.`;

export async function generateCoverLetter(job: MatchedJob): Promise<string> {
  const llm = getLlm();
  if (!llm) throw new Error("nenhum provedor de IA configurado");

  const langInstruction =
    job.language === "en"
      ? "The job posting is in English — write the cover letter in English."
      : "A vaga está em português — escreva a carta em português.";

  const user = `${langInstruction}

VAGA
Empresa: ${job.company}
Título: ${job.title}
Modalidade: ${job.modality}
Descrição:
${job.text}`;

  return llm.complete({ system: SYSTEM_PROMPT, user, maxTokens: 800 });
}

/** Generates letters for the top jobs (capped by config.maxLetters). Skips if no LLM is set. */
export async function attachCoverLetters(jobs: MatchedJob[]): Promise<void> {
  const llm = getLlm();
  if (!llm) {
    console.log("[carta] sem provedor de IA (defina GEMINI_API_KEY, GROQ_API_KEY ou ANTHROPIC_API_KEY) — pulando cartas.");
    return;
  }
  console.log(`[carta] gerando até ${config.maxLetters} cartas via ${llm.name}`);
  for (const job of jobs.slice(0, config.maxLetters)) {
    try {
      job.coverLetter = await generateCoverLetter(job);
    } catch (err) {
      console.warn(`[carta] falha para "${job.title}":`, (err as Error).message);
    }
  }
}
