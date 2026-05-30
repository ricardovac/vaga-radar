import type { Modality } from "./types.js";

/** Lowercase + strip accents, for accent-insensitive matching. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

/** Whole-token match so "go" doesn't match "google" and "java" not "javascript". */
export function containsKeyword(haystackNormalized: string, keyword: string): boolean {
  const k = normalize(keyword).replace(/[.+]/g, "\\$&");
  const re = new RegExp(`(^|[^a-z0-9+])${k}([^a-z0-9+]|$)`, "i");
  return re.test(haystackNormalized);
}

export function detectModality(text: string): Modality {
  const t = normalize(text);
  if (/\b(remoto|remote|home ?office|anywhere)\b/.test(t)) return "remote";
  if (/\b(hibrido|hybrid)\b/.test(t)) return "hybrid";
  if (/\b(presencial|on-?site|no escritorio)\b/.test(t)) return "onsite";
  return "unknown";
}

/** Cheap PT-vs-EN guess from common stopwords. Defaults to pt for BR sources. */
export function detectLanguage(text: string, fallback: "pt" | "en" = "pt"): "pt" | "en" {
  const t = normalize(text);
  const pt = (t.match(/\b(vaga|desenvolvedor|empresa|experiencia|conhecimento|requisitos|beneficios|salario)\b/g) || []).length;
  const en = (t.match(/\b(job|developer|company|experience|requirements|benefits|salary|we are looking)\b/g) || []).length;
  if (pt === 0 && en === 0) return fallback;
  return en > pt ? "en" : "pt";
}

/** Collapse whitespace and cap length so prompts/emails stay reasonable. */
export function clip(text: string, max = 4000): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  return collapsed.length > max ? collapsed.slice(0, max) + "…" : collapsed;
}

export function htmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Flatten HTML (incl. entity-encoded markup, as Greenhouse returns) to readable text. */
export function htmlToText(html: string): string {
  return decodeXmlEntities(html).replace(/<[^>]+>/g, " ");
}

/** Decode XML/HTML entities found in RSS feeds (named + numeric). Inverse of htmlEscape. */
export function decodeXmlEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code =
        body[1] === "x" || body[1] === "X"
          ? parseInt(body.slice(2), 16)
          : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}
