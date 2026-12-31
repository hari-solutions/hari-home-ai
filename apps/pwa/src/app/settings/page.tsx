"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type VoiceSettingsDTO } from "@hari-home-ai/api-contracts";
import type { PlatformCapabilities, SupportedLocale } from "@hari-home-ai/shared-types";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import { detectPwaCapabilities } from "@/lib/capabilities";

export default function SettingsPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<SupportedLocale>("en-IN");
  const [speechRate, setSpeechRate] = useState(1.0);
  const [voiceProfile, setVoiceProfile] = useState("default");
  const [saved, setSaved] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<PlatformCapabilities | null>(null);

  useEffect(() => {
    setCapabilities(detectPwaCapabilities());
    apiRequest<VoiceSettingsDTO>(API_ROUTES.voiceSettings.root)
      .then((s) => {
        setLocale(s.preferredLocale);
        setSpeechRate(s.speechRate);
        setVoiceProfile(s.voiceProfile);
      })
      .catch((err) => {
        if (err instanceof ApiRequestError && err.status === 401) {
          router.replace("/login");
        }
      });
  }, [router]);

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(null);
    await apiRequest(API_ROUTES.voiceSettings.root, {
      method: "PATCH",
      body: JSON.stringify({ preferredLocale: locale, speechRate, voiceProfile }),
    });
    setSaved("Voice settings saved.");
  }

  return (
    <AppShell
      title="Language & Voice Settings"
      subtitle="Configure multilingual preferences and review honest browser capabilities."
    >
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-white/10 bg-surface p-6"
      >
        <label className="block space-y-1.5 text-sm">
          <span className="text-[#A7B0C0]">Preferred Language</span>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as SupportedLocale)}
            className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA]"
          >
            <option value="en-IN">English (India)</option>
            <option value="gu-IN">ગુજરાતી (Gujarati)</option>
            <option value="hi-IN">हिन्दी (Hindi)</option>
          </select>
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-[#A7B0C0]">Speech Rate ({speechRate.toFixed(1)}x)</span>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-[#A7B0C0]">Voice Profile</span>
          <input
            value={voiceProfile}
            onChange={(e) => setVoiceProfile(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-elevated px-3.5 py-2.5 text-[#F5F7FA]"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Save Settings
        </button>
        {saved && <p className="text-sm text-status-success">{saved}</p>}
      </form>

      {capabilities && (
        <section className="rounded-2xl border border-white/10 bg-surface p-6">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-[#6E7787]">
            Detected PWA Capabilities
          </h2>
          <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            {Object.entries(capabilities).map(([key, supported]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-2.5"
              >
                <dt className="text-[#A7B0C0]">{key}</dt>
                <dd className={supported ? "text-status-success" : "text-status-offline"}>
                  {supported ? "Supported" : "Unavailable"}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </AppShell>
  );
}
