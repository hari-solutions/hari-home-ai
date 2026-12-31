"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_ROUTES, type MediaAssetDTO } from "@hari-home-ai/api-contracts";
import { AppShell } from "@/components/AppShell";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

export default function MediaPage() {
  const router = useRouter();
  const [assets, setAssets] = useState<MediaAssetDTO[]>([]);
  const [activeAsset, setActiveAsset] = useState<MediaAssetDTO | null>(null);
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
          title: title.trim(),
          storageKey: storageKey.trim(),
          mimeType: "audio/mpeg",
          sizeBytes: 0,
        }),
      });
      setTitle("");
      setStorageKey("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add media item.");
    }
  }

  async function handleDelete(id: string) {
    await apiRequest(API_ROUTES.media.byId(id), { method: "DELETE" });
    if (activeAsset?.id === id) setActiveAsset(null);
    await refresh();
  }

  return (
    <AppShell title="Media Library & Audio Player" subtitle="Household audio tracks and built-in player.">
      {error && (
        <p role="alert" className="rounded-lg border border-status-danger/40 bg-status-danger/10 p-3 text-sm text-[#FFD2CE]">
          {error}
        </p>
      )}

      {activeAsset && (
        <section className="space-y-3 rounded-2xl border border-accent/30 bg-surface p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-accent">Now Playing</p>
              <h2 className="text-lg font-medium text-[#F5F7FA]">{activeAsset.title}</h2>
            </div>
            <span className="text-xs text-[#6E7787]">{activeAsset.mimeType}</span>
          </div>
          <audio controls autoPlay src={activeAsset.storageKey} className="w-full" />
        </section>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-surface p-6 sm:grid-cols-3">
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Track title"
          className="rounded-lg border border-white/10 bg-elevated px-3.5 py-2 text-sm text-[#F5F7FA]"
        />
        <input
          required
          value={storageKey}
          onChange={(e) => setStorageKey(e.target.value)}
          placeholder="Audio URL (https://...)"
          className="rounded-lg border border-white/10 bg-elevated px-3.5 py-2 text-sm text-[#F5F7FA]"
        />
        <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover">
          Add Track
        </button>
      </form>

      <section className="rounded-2xl border border-white/10 bg-surface p-6">
        {assets.length === 0 ? (
          <p className="text-sm text-[#A7B0C0]">No audio tracks in your household media library yet.</p>
        ) : (
          <ul className="space-y-2">
            {assets.map((asset) => (
              <li
                key={asset.id}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-elevated px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[#F5F7FA]">{asset.title}</p>
                  <p className="text-xs text-[#6E7787]">{asset.mimeType}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveAsset(asset)}
                    className="rounded-md bg-accent/15 px-3 py-1 text-xs font-medium text-accent hover:bg-accent/25"
                  >
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(asset.id)}
                    className="text-xs text-status-danger hover:underline"
                  >
                    Delete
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

