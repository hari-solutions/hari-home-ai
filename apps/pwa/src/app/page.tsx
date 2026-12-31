import { VoiceOrb } from "@/components/VoiceOrb";

const PLANNED_MODULES = [
  "Authentication & onboarding",
  "Household dashboard",
  "Voice assistant interface",
  "Conversation history",
  "Family profiles",
  "Emergency contacts",
  "Memory management",
  "Language & voice settings",
  "Media library",
  "Audio player",
  "AI inference node status",
  "Device management",
  "Notifications",
  "Privacy & security",
  "Account settings",
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-between px-6 py-12">
      <header className="flex items-center justify-between border-b border-white/10 pb-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Hari Home AI</h1>
          <p className="text-sm text-[#A7B0C0]">Phase 0 Foundation Scaffold</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/login"
            className="rounded-lg border border-white/10 bg-surface px-3.5 py-1.5 text-xs font-medium text-[#F5F7FA] hover:bg-elevated"
          >
            Sign in
          </a>
          <a
            href="/register"
            className="rounded-lg bg-accent px-3.5 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
          >
            Get started
          </a>
        </div>
      </header>

      <section className="flex flex-col items-center gap-8 py-16 text-center">
        <VoiceOrb state="offline" />
        <div className="max-w-lg space-y-2">
          <h2 className="text-2xl font-medium tracking-tight">
            Multilingual household intelligence, privately hosted.
          </h2>
          <p className="text-sm leading-relaxed text-[#A7B0C0]">
            The PWA supports active-session microphone interaction once connected to your backend
            and AI inference node. Always-on wake word and screen-off listening are reserved for the
            native Android client.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        <h3 className="mb-4 text-sm font-medium uppercase tracking-wider text-[#6E7787]">
          Planned PWA Modules (Shared /api/v1 Contracts)
        </h3>
        <ul className="grid grid-cols-1 gap-2 text-sm text-[#A7B0C0] sm:grid-cols-2 md:grid-cols-3">
          {PLANNED_MODULES.map((mod) => (
            <li
              key={mod}
              className="rounded-lg border border-white/5 bg-elevated px-3 py-2 text-[#F5F7FA]/85"
            >
              {mod}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

