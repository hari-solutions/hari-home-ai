export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <div className="max-w-md space-y-3 rounded-2xl border border-white/10 bg-surface p-8">
        <h1 className="text-xl font-semibold text-[#F5F7FA]">You are offline</h1>
        <p className="text-sm text-[#A7B0C0]">
          Hari Home AI requires a connection to your household backend for live conversations and AI
          inference. Sensitive household data is intentionally not cached offline.
        </p>
      </div>
    </main>
  );
}

