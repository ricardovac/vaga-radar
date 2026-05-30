import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";

export interface LlmRequest {
  system: string;
  user: string;
  maxTokens: number;
  /** Use the cheaper/faster model when the provider has tiers (e.g. triage). */
  cheap?: boolean;
}

export interface LlmProvider {
  name: string;
  complete(req: LlmRequest): Promise<string>;
}

/** Anthropic (paid). Keeps the stable system prefix prompt-cached and the opus/haiku split. */
class AnthropicProvider implements LlmProvider {
  name = "anthropic";
  private client = new Anthropic({ apiKey: config.anthropicApiKey });

  async complete({ system, user, maxTokens, cheap }: LlmRequest): Promise<string> {
    const res = await this.client.messages.create({
      model: cheap ? config.triageModel : config.anthropicModel,
      max_tokens: maxTokens,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: user }],
    });
    return res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();
  }
}

/** Google Gemini — generous free tier (get a key at aistudio.google.com/apikey, no card). */
class GeminiProvider implements LlmProvider {
  name = "gemini";

  async complete({ system, user, maxTokens }: LlmRequest): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // System + user folded into one turn — the most broadly compatible Gemini request.
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${system}\n\n${user}` }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    });
    if (!res.ok) throw new Error(`gemini ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return (data.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();
  }
}

/** Groq — free, fast, OpenAI-compatible (get a key at console.groq.com). */
class GroqProvider implements LlmProvider {
  name = "groq";

  async complete({ system, user, maxTokens }: LlmRequest): Promise<string> {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.groqApiKey}` },
      body: JSON.stringify({
        model: config.groqModel,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`groq ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return (data.choices?.[0]?.message?.content ?? "").trim();
  }
}

function select(): LlmProvider | null {
  const explicit = config.llmProvider;
  if (explicit === "gemini") return config.geminiApiKey ? new GeminiProvider() : null;
  if (explicit === "groq") return config.groqApiKey ? new GroqProvider() : null;
  if (explicit === "anthropic") return config.anthropicApiKey ? new AnthropicProvider() : null;
  // Auto: prefer the free tiers, fall back to Anthropic.
  if (config.geminiApiKey) return new GeminiProvider();
  if (config.groqApiKey) return new GroqProvider();
  if (config.anthropicApiKey) return new AnthropicProvider();
  return null;
}

let cached: LlmProvider | null | undefined;

/** The active LLM provider, or null when no key is configured (AI features then skip). */
export function getLlm(): LlmProvider | null {
  if (cached === undefined) cached = select();
  return cached;
}
