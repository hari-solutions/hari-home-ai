import type { BackendEnv } from "@hari-home-ai/validation";
import type { SupportedLocale } from "@hari-home-ai/shared-types";

export interface ChatMessageInput {
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
}

export interface CloudProviderInfo {
  provider: "openai" | "gemini";
  model: string;
}

const LOCALE_LABELS: Record<SupportedLocale, string> = {
  "en-IN": "English (India)",
  "gu-IN": "Gujarati (ગુજરાતી)",
  "hi-IN": "Hindi (हिन्दी)",
};

export function resolveCloudProvider(env: BackendEnv): CloudProviderInfo | null {
  if (env.AI_CLOUD_PROVIDER === "none") return null;

  const hasOpenAi = Boolean(env.OPENAI_API_KEY && env.OPENAI_API_KEY.trim().length > 10);
  const hasGemini = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 10);

  if (env.AI_CLOUD_PROVIDER === "openai" && hasOpenAi) {
    return { provider: "openai", model: env.OPENAI_MODEL };
  }
  if (env.AI_CLOUD_PROVIDER === "gemini" && hasGemini) {
    return { provider: "gemini", model: env.GEMINI_MODEL };
  }
  if (env.AI_CLOUD_PROVIDER === "auto") {
    if (hasOpenAi) return { provider: "openai", model: env.OPENAI_MODEL };
    if (hasGemini) return { provider: "gemini", model: env.GEMINI_MODEL };
  }
  return null;
}

function buildSystemPrompt(locale: SupportedLocale): string {
  const lang = LOCALE_LABELS[locale] ?? "English (India)";
  return [
    "You are Hari, a warm, concise, privacy-conscious multilingual household AI assistant.",
    `Respond primarily in ${lang} unless the user explicitly writes in another language.`,
    "Keep answers helpful, accurate, and family-friendly. Never fabricate facts or claim to have performed external actions you did not perform.",
  ].join(" ");
}

export async function runCloudChat(
  env: BackendEnv,
  messages: ChatMessageInput[],
  locale: SupportedLocale,
): Promise<{ text: string; provider: "openai" | "gemini"; model: string }> {
  const active = resolveCloudProvider(env);
  if (!active) {
    throw new Error("No cloud AI provider is configured.");
  }

  const systemPrompt = buildSystemPrompt(locale);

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

  // Google Gemini REST API (generativelanguage.googleapis.com)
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

