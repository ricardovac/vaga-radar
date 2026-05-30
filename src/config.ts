import "dotenv/config";

function env(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

export const config = {
  // LLM provider for triage + cover letters. Leave LLM_PROVIDER empty to auto-pick:
  // prefers a free tier (Gemini → Groq) and falls back to Anthropic. Set it to force one.
  llmProvider: env("LLM_PROVIDER"), // "" | "gemini" | "groq" | "anthropic"
  anthropicApiKey: env("ANTHROPIC_API_KEY"),
  anthropicModel: env("ANTHROPIC_MODEL", "claude-opus-4-7"),
  // Google Gemini — free key (no card) em aistudio.google.com/apikey.
  geminiApiKey: env("GEMINI_API_KEY"),
  geminiModel: env("GEMINI_MODEL", "gemini-2.0-flash"),
  // Groq — free key em console.groq.com.
  groqApiKey: env("GROQ_API_KEY"),
  groqModel: env("GROQ_MODEL", "llama-3.3-70b-versatile"),
  gmailUser: env("GMAIL_USER"),
  gmailAppPassword: env("GMAIL_APP_PASSWORD"),
  // Only honor NOTIFY_TO if it's a real address — guards against the placeholder
  // "GMAIL_USER" leaking from .env.example and producing "No recipients defined".
  notifyTo: env("NOTIFY_TO").includes("@") ? env("NOTIFY_TO") : env("GMAIL_USER"),
  githubToken: env("GITHUB_TOKEN"),
  dryRun: env("DRY_RUN") === "true",
  /** Cap cover letters generated per run, to bound API cost. */
  maxLetters: Number(env("MAX_LETTERS", "8")),
  /** Instant push via Telegram (optional — empty = skip, e-mail stays primary). */
  telegramBotToken: env("TELEGRAM_BOT_TOKEN"),
  telegramChatId: env("TELEGRAM_CHAT_ID"),
  /** AI relevance triage. Cheap model: it only scores/dedupes, doesn't write prose. */
  triageModel: env("TRIAGE_MODEL", "claude-haiku-4-5"),
  /** Drop jobs the triage scores below this fit (0-100). */
  triageMinScore: Number(env("TRIAGE_MIN_SCORE", "55")),
  /** Cap jobs sent to the triage model per run, to bound API cost. */
  triageMaxInput: Number(env("TRIAGE_MAX_INPUT", "30")),
};

/** GitHub repos that post dev jobs as issues. Add more as you find them. */
export const githubVagaRepos = [
  "frontendbr/vagas",
  "backend-br/vagas",
  "react-brasil/vagas",
];

/**
 * Public ATS job boards. Each entry is the company's board slug — find it in the
 * board URL (e.g. boards.greenhouse.io/<slug>, jobs.lever.co/<slug>,
 * jobs.ashbyhq.com/<slug>, <slug>.workable.com). All four APIs are public + read-only.
 * Seed lists; extend with companies you'd actually apply to.
 */
export const greenhouseCompanies: string[] = [];
export const leverCompanies: string[] = [];
export const ashbyCompanies: string[] = [];
export const workableCompanies: string[] = [];

/** Search terms sent to the Gupy public portal API. */
export const gupyTerms = [
  "desenvolvedor",
  "engenheiro de software",
  "react",
  "vue",
  "golang",
  "node",
  "fullstack",
];

/**
 * Stack keywords. A job must match at least one to be considered relevant.
 * Matching is accent-insensitive and word-boundary aware (see filter.ts).
 */
export const stackKeywords = [
  "vue",
  "vue.js",
  "vuejs",
  "nuxt",
  "react",
  "react.js",
  "reactjs",
  "next",
  "next.js",
  "nextjs",
  "node",
  "node.js",
  "nodejs",
  "nest",
  "nestjs",
  "typescript",
  "javascript",
  "golang",
  "go",
  "php",
  "laravel",
  "java",
  "spring",
  "fullstack",
  "full stack",
  "full-stack",
  "front end",
  "front-end",
  "frontend",
  "back end",
  "back-end",
  "backend",
  "graphql",
  "agentic",
  "ia",
  "llm",
  "inteligencia artificial",
];

/** If a posting contains any of these, it's dropped. */
export const excludeKeywords = [
  // Below Ricardo's level.
  "estagio",
  "estagiario",
  "estagiária",
  "trainee",
  "menor aprendiz",
  "jovem aprendiz",
  // Mobile roles — Ricardo is web/back-end, not a mobile dev. We match concrete
  // mobile stacks, not the bare word "mobile" (that would drop web posts saying
  // "mobile-first"). "swift"/"kotlin" are left out too: they collide with the SWIFT
  // banking network and with back-end Kotlin/Spring; "ios"/"swiftui" already catch iOS.
  "android",
  "ios",
  "react native",
  "react-native",
  "flutter",
  "swiftui",
  "objective-c",
  "xamarin",
  "ionic",
  "jetpack compose",
  "desenvolvedor mobile",
  "developer mobile",
  "mobile developer",
  "engenheiro mobile",
  "#mobile",
];

/**
 * Modalities Ricardo accepts. Onsite-only postings are filtered out;
 * "unknown" is kept (many BR repo posts don't tag modality cleanly).
 */
export const acceptedModalities = new Set(["remote", "hybrid", "unknown"]);

/** Short profile fed to the cover-letter prompt. Stable prefix → prompt-cached. */
export const profile = `Ricardo Vinicius Amaral Clemente — Engenheiro de Software Full Stack, ~4 anos de experiência, São Paulo (remoto).
Stack: TypeScript (React, Next.js, Vue 3, Nuxt, NestJS, Node), Go (gqlgen), Java/Spring, PHP/Laravel, SQL/PostgreSQL, Prisma, GraphQL, REST, WebSockets.
Diferencial: desenvolvimento assistido por IA estruturado (Claude Code — agents, slash commands, hooks, MCP), code review automatizado, monorepos.
DevOps: Docker, Bun, Vite, Git, CI/CD (GitHub Actions, Vercel).
Experiência: Solutis Tecnologias (desde set/2024), Versary (engenheiro fundador, desde jun/2025). Formado em Ciência da Computação (Cruzeiro do Sul, dez/2025).
Idiomas: Português nativo, Inglês avançado. Contato: ricardoviicius@gmail.com.`;
