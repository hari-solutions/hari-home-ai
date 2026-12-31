"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <div className="max-w-md space-y-4 rounded-2xl border border-white/10 bg-surface p-8">
        <h2 className="text-lg font-semibold text-[#F5F7FA]">Something went wrong</h2>
        <p className="text-sm text-[#A7B0C0]">{error.message || "Unexpected application error."}</p>
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Try again
        </button>
      </div>
    </main>
  );
}

