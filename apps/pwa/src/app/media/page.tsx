"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Disc3, ExternalLink, Music, Play, Plus, Search, Trash2 } from "lucide-react";
import {
  API_ROUTES,
  type MediaAssetDTO,
  type SpotifyMediaType,
  type SpotifySearchItemDTO,
  type SpotifyStatusDTO,
} from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

const SPOTIFY_TABS: Array<{ type: SpotifyMediaType; label: string; sample: string }> = [
  { type: "track", label: "Songs & Music", sample: "Arijit Singh" },
  { type: "audiobook", label: "Audiobooks", sample: "Atomic Habits" },
  { type: "show", label: "Stories & Podcasts", sample: "Kids Bedtime Stories" },
  { type: "playlist", label: "Devotional & Relaxation", sample: "Gujarati Bhajan" },
];

export default function MediaPage() {
  const router = useRouter();
  const { notify } = useToast();

  // Spotify state
  const [spotifyStatus, setSpotifyStatus] = useState<SpotifyStatusDTO | null>(null);
  const [spotifyType, setSpotifyType] = useState<SpotifyMediaType>("track");
  const [spotifyQuery, setSpotifyQuery] = useState("");
  const [spotifyResults, setSpotifyResults] = useState<SpotifySearchItemDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const [activeEmbed, setActiveEmbed] = useState<{ title: string; embedUrl: string } | null>(null);

  // Household library state
  const [assets, setAssets] = useState<MediaAssetDTO[]>([]);
  const [activeAsset, setActiveAsset] = useState<MediaAssetDTO | null>(null);
  const [engineState, setEngineState] = useState<"idle" | "playing" | "paused" | "error">("idle");
  const [title, setTitle] = useState("");
  const [storageKey, setStorageKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const [lib, sp] = await Promise.all([
        apiRequest<MediaAssetDTO[]>(API_ROUTES.media.root),
        apiRequest<SpotifyStatusDTO>(API_ROUTES.media.spotifyStatus).catch(() => null),
      ]);
      setAssets(lib);
      setSpotifyStatus(sp);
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

  async function runSpotifySearch(q: string, type: SpotifyMediaType) {
    if (!q.trim()) return;
    setError(null);
    setSearching(true);
    try {
      const params = new URLSearchParams({ q: q.trim(), type, limit: "12" });
      const items = await apiRequest<SpotifySearchItemDTO[]>(
        `${API_ROUTES.media.spotifySearch}?${params.toString()}`,
      );
      setSpotifyResults(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Spotify search failed.");
    } finally {
      setSearching(false);
    }
  }

  async function handleSpotifySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await runSpotifySearch(spotifyQuery, spotifyType);
  }

  async function handleSaveSpotifyItem(item: SpotifySearchItemDTO) {
    setError(null);
    try {
      await apiRequest(API_ROUTES.media.root, {
        method: "POST",
        body: JSON.stringify({
          title: `${item.title} — ${item.subtitle}`,
          storageKey: item.embedUrl,
          mimeType: `spotify/${item.type}`,
          sizeBytes: 0,
          durationMs: item.durationMs ?? undefined,
        }),
      });
      notify(`Saved "${item.title}" to Household Library`, "success");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save Spotify item.");
    }
  }

  async function handleAddCustom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest(API_ROUTES.media.root, {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          storageKey: storageKey.trim(),
          mimeType: "audio/mpeg",
          sizeBytes: 0,
        }),
      });
      setTitle("");
      setStorageKey("");
      notify("Audio track added to Household Library", "success");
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
    notify("Removed from library", "info");
    await refresh();
  }

  return (
    <AppShell
      title="Media, Music, Audiobooks & Stories"
      subtitle="Spotify Web API integration for songs, audiobooks, children's stories, devotional playlists, and your household library."
    >
      {error && <ErrorState message={error} onRetry={() => void refresh()} />}

      {/* Spotify Integration Header + Catalog Search */}
      <section className="hari-card space-y-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-status-success/15 text-status-success">
              <Disc3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink-primary">Spotify API Connection</h2>
              <p className="text-xs text-ink-secondary">
                Search songs, music, audiobooks, podcasts &amp; stories (Market: {spotifyStatus?.market ?? "IN"})
              </p>
            </div>
          </div>
          <StatusBadge
            tone={spotifyStatus?.configured ? "success" : "warning"}
            label={
              spotifyStatus?.configured
                ? "Spotify API Connected"
                : "Ready — Add Spotify Client ID & Secret"
            }
          />
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Spotify content types">
          {SPOTIFY_TABS.map((tab) => (
            <button
              key={tab.type}
              type="button"
              role="tab"
              aria-selected={spotifyType === tab.type}
              onClick={() => setSpotifyType(tab.type)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                spotifyType === tab.type
                  ? "bg-accent text-white"
                  : "border border-white/10 bg-elevated text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSpotifySubmit} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={spotifyQuery}
              onChange={(e) => setSpotifyQuery(e.target.value)}
              placeholder={`Search Spotify ${SPOTIFY_TABS.find((t) => t.type === spotifyType)?.label.toLowerCase()}...`}
              className="w-full rounded-xl border border-white/10 bg-elevated py-2.5 pl-10 pr-4 text-sm text-ink-primary placeholder:text-ink-muted"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl bg-status-success px-5 py-2.5 text-sm font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
          >
            {searching ? "Searching..." : "Search Spotify"}
          </button>
        </form>

        {/* Quick discovery chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-ink-muted">Quick search:</span>
          {SPOTIFY_TABS.map((tab) => (
            <button
              key={tab.sample}
              type="button"
              onClick={() => {
                setSpotifyType(tab.type);
                setSpotifyQuery(tab.sample);
                void runSpotifySearch(tab.sample, tab.type);
              }}
              className="rounded-lg border border-white/10 bg-elevated px-2.5 py-1 text-ink-secondary hover:border-accent/40 hover:text-ink-primary"
            >
              {tab.sample}
            </button>
          ))}
        </div>

        {/* Active Spotify Embed Player */}
        {activeEmbed && (
          <div className="space-y-2 rounded-2xl border border-status-success/30 bg-canvas/80 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-status-success">
                Spotify Player — {activeEmbed.title}
              </p>
              <button
                type="button"
                onClick={() => setActiveEmbed(null)}
                className="text-xs text-ink-muted hover:text-ink-primary"
              >
                Close player
              </button>
            </div>
            <iframe
              src={activeEmbed.embedUrl}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              title={activeEmbed.title}
              className="rounded-xl border-0"
            />
          </div>
        )}

        {/* Spotify Search Results Grid */}
        {spotifyResults.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {spotifyResults.map((item) => (
              <article
                key={`${item.type}-${item.id}`}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-elevated p-3"
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-surface text-ink-muted">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-primary">{item.title}</p>
                  <p className="truncate text-xs text-ink-secondary">{item.subtitle}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveEmbed({ title: item.title, embedUrl: item.embedUrl })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-status-success/15 px-2.5 py-1 text-[11px] font-medium text-status-success hover:bg-status-success/25"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveSpotifyItem(item)}
                      className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2.5 py-1 text-[11px] font-medium text-accent-cyan hover:bg-accent/25"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>Save</span>
                    </button>
                    <a
                      href={item.spotifyUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${item.title} on Spotify`}
                      className="ml-auto text-ink-muted hover:text-ink-primary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Household Saved Library + Direct HTML5 Audio Player */}
      {activeAsset && !activeAsset.mimeType.startsWith("spotify/") && (
        <section className="hari-card space-y-3 rounded-2xl border-accent/35 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-accent-cyan">
                Direct Audio Player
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

      <section className="hari-card space-y-4 rounded-2xl p-6">
        <h2 className="text-sm font-semibold text-ink-primary">Household Saved Library</h2>
        <form onSubmit={handleAddCustom} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Custom audio title"
            className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
          />
          <input
            required
            type="url"
            value={storageKey}
            onChange={(e) => setStorageKey(e.target.value)}
            placeholder="Direct audio URL (https://...)"
            className="rounded-xl border border-white/10 bg-elevated px-3.5 py-2.5 text-sm text-ink-primary"
          />
          <button
            type="submit"
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover"
          >
            Add Custom URL
          </button>
        </form>

        {assets.length === 0 ? (
          <EmptyState
            title="No saved tracks or stories yet"
            description="Search Spotify above and click Save, or add a direct audio URL."
            icon={<Music className="h-5 w-5" />}
          />
        ) : (
          <ul className="space-y-2.5">
            {assets.map((asset) => (
              <li
                key={asset.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-primary">{asset.title}</p>
                  <p className="text-xs text-ink-muted">{asset.mimeType}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (asset.mimeType.startsWith("spotify/")) {
                        setActiveEmbed({ title: asset.title, embedUrl: asset.storageKey });
                      } else {
                        setActiveAsset(asset);
                        setEngineState("paused");
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent/15 px-3 py-1.5 text-xs font-medium text-accent-cyan hover:bg-accent/25"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play</span>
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
