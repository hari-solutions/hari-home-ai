import type { BackendEnv } from "@hari-home-ai/validation";
import type { SupportedLocale } from "@hari-home-ai/shared-types";

export interface ChatMessageInput {
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
}

export interface CloudProviderInfo {
  id: string;
  provider: "openai" | "gemini";
  name: string;
  model: string;
}

const LOCALE_LABELS: Record<SupportedLocale, string> = {
  "en-IN": "English (India)",
  "gu-IN": "Gujarati (ગુજરાતી)",
  "hi-IN": "Hindi (हिन्दी)",
};

/**
 * Returns ALL configured Cloud AI providers (OpenAI and/or Google Gemini)
 * ordered by priority (respecting AI_CLOUD_PROVIDER preference).
 */
export function listConfiguredCloudProviders(env: BackendEnv): CloudProviderInfo[] {
  if (env.AI_CLOUD_PROVIDER === "none") return [];

  const providers: CloudProviderInfo[] = [];
  const hasOpenAi = Boolean(env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim().length > 10);
  const hasGemini = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);

  const openAiEntry: CloudProviderInfo = {
    id: "00000000-0000-0000-0000-000000000001",
    provider: "openai",
    name: "Cloud AI (OpenAI)",
    model: env.OPENAI_MODEL,
  };
  const geminiEntry: CloudProviderInfo = {
    id: "00000000-0000-0000-0000-000000000002",
    provider: "gemini",
    name: "Cloud AI (Google Gemini)",
    model: env.GEMINI_MODEL,
  };

  if (env.AI_CLOUD_PROVIDER === "gemini") {
    if (hasGemini) providers.push(geminiEntry);
    if (hasOpenAi) providers.push(openAiEntry);
  } else {
    if (hasOpenAi) providers.push(openAiEntry);
    if (hasGemini) providers.push(geminiEntry);
  }

  return providers;
}

function buildSystemPrompt(locale: SupportedLocale): string {
  const lang = LOCALE_LABELS[locale] ?? "English (India)";
  return [
    "You are Hari, a warm, concise, privacy-conscious multilingual household AI assistant.",
    `Respond primarily in ${lang} unless the user explicitly writes in another language.`,
    "Keep answers helpful, accurate, and family-friendly. Never fabricate facts or claim to have performed external actions you did not perform.",
  ].join(" ");
}

async function callSingleProvider(
  env: BackendEnv,
  active: CloudProviderInfo,
  messages: ChatMessageInput[],
  systemPrompt: string,
): Promise<{ text: string; provider: "openai" | "gemini"; model: string }> {
  if (active.provider === "openai") {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.OPENAI_API_KEY!.trim()}`,
      },
      body: JSON.stringify({
        model: active.model,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map((m) => ({
            role: m.role.toLowerCase(),
            content: m.content,
          })),
        ],
        temperature: 0.6,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("OpenAI returned an empty response.");
    return { text, provider: "openai", model: active.model };
  }

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    active.model,
  )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY!.trim())}`;

  const res = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map((m) => ({
        role: m.role === "ASSISTANT" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty response.");
  return { text, provider: "gemini", model: active.model };
}

/**
 * Runs chat inference across configured cloud providers with automatic failover
 * (e.g., if OpenAI returns a quota/rate-limit error, automatically falls back to Gemini).
 */
export async function runCloudChat(
  env: BackendEnv,
  messages: ChatMessageInput[],
  locale: SupportedLocale,
): Promise<{ text: string; provider: "openai" | "gemini"; model: string }> {
  const providers = listConfiguredCloudProviders(env);
  if (providers.length === 0) {
    throw new Error("No Cloud AI provider is configured.");
  }

  const systemPrompt = buildSystemPrompt(locale);
  let lastError: unknown;

  for (const provider of providers) {
    try {
      return await callSingleProvider(env, provider, messages, systemPrompt);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("All Cloud AI providers failed.");
}
