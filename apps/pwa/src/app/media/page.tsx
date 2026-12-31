"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Music, Play, Trash2 } from "lucide-react";
import { API_ROUTES, type MediaAssetDTO } from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

const CATEGORIES = ["All", "Music", "Children's Stories", "Devotional", "Relaxation"] as const;

export default function MediaPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [assets, setAssets] = useState<MediaAssetDTO[]>([]);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [activeAsset, setActiveAsset] = useState<MediaAssetDTO | null>(null);
  const [engineState, setEngineState] = useState<"idle" | "playing" | "paused" | "error">("idle");
  const [title, setTitle] = useState("");
  const [storageKey, setStorageKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const data = await apiRequest<MediaAssetDTO[]>(API_ROUTES.media.root);
      setAssets(data);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load media library.");
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest(API_ROUTES.media.root, {
        method: "POST",
        body: JSON.stringify({
          title: category === "All" ? title.trim() : `[${category}] ${title.trim()}`,
          storageKey: storageKey.trim(),
          mimeType: "audio/mpeg",
          sizeBytes: 0,
        }),
      });
      setTitle("");
      setStorageKey("");
      notify("Media track added to library", "success");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add media item.");
    }
  }

  async function handleDelete(id: string) {
    await apiRequest(API_ROUTES.media.byId(id), { method: "DELETE" });
    if (activeAsset?.id === id) {
      setActiveAsset(null);
      setEngineState("idle");
    }
    notify("Track removed", "info");
    await refresh();
  }

  const visibleAssets =
    category === "All"
      ? assets
      : assets.filter((a) => a.title.toLowerCase().includes(category.toLowerCase()));

  return (
    <AppShell
      title="Media & Stories"
      subtitle="Music, children's stories, devotional audio, and relaxation tracks."
    >
      {error && <ErrorState message={error} onRetry={() => void refresh()} />}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Media categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
              category === cat
                ? "bg-accent text-white"
                : "border border-white/10 bg-surface text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Adapter-backed HTML5 Audio Player: only reports "Playing" when real media engine fires onPlay */}
      {activeAsset && (
        <section className="hari-card space-y-3 rounded-2xl border-accent/35 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-accent-cyan">
                Audio Engine
              </p>
              <h2 className="text-lg font-semibold text-ink-primary">{activeAsset.title}</h2>
            </div>
            <StatusBadge
              tone={
                engineState === "playing"
                  ? "success"
                  : engineState === "error"
                    ? "danger"
                    : "offline"
              }
              label={
                engineState === "playing"
                  ? "Playing (Confirmed)"
                  : engineState === "error"
                    ? "Playback Error"
                    : "Paused / Ready"
              }
            />
          </div>
          <audio
            controls
            src={activeAsset.storageKey}
            onPlay={() => setEngineState("playing")}
            onPause={() => setEngineState("paused")}
            onEnded={() => setEngineState("paused")}
            onError={() => setEngineState("error")}
            className="w-full"
          />
        </section>
      )}

      <form
        onSubmit={handleAdd}
        className="hari-card grid grid-cols-1 gap-3 rounded-2xl p-6 sm:grid-cols-3"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Track or story title"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <input
          required
          type="url"
          value={storageKey}
          onChange={(e) => setStorageKey(e.target.value)}
          placeholder="Audio URL (https://...)"
          className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
        />
        <button
          type="submit"
          className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
        >
          Add to Library
        </button>
      </form>

      <section className="hari-card rounded-2xl p-6">
        {visibleAssets.length === 0 ? (
          <EmptyState
            title="No audio tracks in this category"
            description="Add a music track, bedtime story, devotional chant, or relaxation audio URL above."
            icon={<Music className="h-5 w-5" />}
          />
        ) : (
          <ul className="space-y-2.5">
            {visibleAssets.map((asset) => (
              <li
                key={asset.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-ink-primary">{asset.title}</p>
                  <p className="text-xs text-ink-muted">{asset.mimeType}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveAsset(asset);
                      setEngineState("paused");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent/15 px-3 py-1.5 text-xs font-medium text-accent-cyan hover:bg-accent/25"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Load</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${asset.title}`}
                    onClick={() => void handleDelete(asset.id)}
                    className="rounded-lg border border-white/10 bg-surface p-2 text-status-danger hover:bg-status-danger/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
