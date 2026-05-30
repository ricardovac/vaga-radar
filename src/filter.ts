import { acceptedModalities, excludeKeywords, stackKeywords } from "./config.js";
import type { Job, MatchedJob, Seniority } from "./types.js";
import { containsKeyword, normalize } from "./util.js";

/** Keeps jobs that match the stack + accepted modality, then ranks by preference. */
export function filterAndRank(jobs: Job[]): MatchedJob[] {
  const matched: MatchedJob[] = [];

  for (const job of jobs) {
    const haystack = normalize(job.text);

    if (excludeKeywords.some((k) => containsKeyword(haystack, k))) continue;
    if (!acceptedModalities.has(job.modality)) continue;

    const matchedKeywords = stackKeywords.filter((k) => containsKeyword(haystack, k));
    if (matchedKeywords.length === 0) continue;

    const seniority = detectSeniority(haystack);
    const hasSalaryInfo = detectSalary(haystack);

    matched.push({
      ...job,
      matchedKeywords: dedupe(matchedKeywords),
      seniority,
      hasSalaryInfo,
      score: score(seniority, hasSalaryInfo, matchedKeywords.length),
    });
  }

  return matched.sort((a, b) => b.score - a.score);
}

function detectSeniority(haystack: string): Seniority {
  // Order matters: pleno is the preference, check it before senior/junior.
  if (/\b(pleno|mid[\s-]?level|mid-?senior)\b/.test(haystack)) return "pleno";
  if (/\b(junior|jr)\b/.test(haystack)) return "junior";
  if (/\b(senior|sr|especialista|staff|principal|tech\s?lead|lead)\b/.test(haystack)) return "senior";
  return "unknown";
}

function detectSalary(haystack: string): boolean {
  // normalize() already lowercased + stripped accents, so "R$" -> "r$", "salário" -> "salario".
  return /r\$|salario|salary|remuneracao|faixa salarial|usd|\$\s?\d/.test(haystack);
}

/**
 * Seniority tier dominates (pleno > junior > unknown > senior — Ricardo's preference);
 * salary and stack overlap only re-order *within* a tier, never across it.
 */
function score(seniority: Seniority, hasSalaryInfo: boolean, keywordCount: number): number {
  const seniorityScore = { pleno: 400, junior: 300, unknown: 150, senior: 50 }[seniority];
  const salaryScore = hasSalaryInfo ? 20 : 0;
  const keywordScore = Math.min(keywordCount, 5) * 2;
  return seniorityScore + salaryScore + keywordScore;
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}
