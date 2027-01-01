import type { BackendEnv } from "@hari-home-ai/validation";
import type {
  SpotifyMediaType,
  SpotifySearchItemDTO,
  SpotifyStatusDTO,
} from "@hari-home-ai/api-contracts";

let cachedAppToken: { token: string; expiresAtMs: number } | null = null;

export function getSpotifyStatus(env: BackendEnv): SpotifyStatusDTO {
  const configured = Boolean(
    env.SPOTIFY_CLIENT_ID?.trim() && env.SPOTIFY_CLIENT_SECRET?.trim(),
  );
  const oauthReady = configured && Boolean(env.SPOTIFY_REDIRECT_URI?.trim());
  return {
    configured,
    oauthReady,
    market: "IN",
    supportedTypes: ["track", "audiobook", "show", "episode", "playlist"],
  };
}

export function buildSpotifyAuthorizeUrl(env: BackendEnv, state: string): string | null {
  if (!env.SPOTIFY_CLIENT_ID?.trim() || !env.SPOTIFY_REDIRECT_URI?.trim()) return null;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: env.SPOTIFY_CLIENT_ID.trim(),
    scope:
      "user-read-playback-state user-modify-playback-state streaming playlist-read-private user-library-read",
    redirect_uri: env.SPOTIFY_REDIRECT_URI.trim(),
    state,
  });
  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

async function getSpotifyAppToken(env: BackendEnv): Promise<string> {
  if (cachedAppToken && Date.now() < cachedAppToken.expiresAtMs - 30_000) {
    return cachedAppToken.token;
  }
  const clientId = env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Spotify credentials are not configured.");
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Spotify auth error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedAppToken = {
    token: data.access_token,
    expiresAtMs: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

export async function searchSpotifyCatalog(
  env: BackendEnv,
  query: string,
  type: SpotifyMediaType,
  limit: number,
): Promise<SpotifySearchItemDTO[]> {
  const token = await getSpotifyAppToken(env);
  const params = new URLSearchParams({
    q: query,
    type,
    market: "IN",
    limit: String(limit),
  });

  const res = await fetch(`https://api.spotify.com/v1/search?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Spotify search error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const payload = (await res.json()) as Record<string, { items?: Array<Record<string, unknown>> }>;
  const pluralKey = `${type}s`;
  const rawItems = payload[pluralKey]?.items ?? [];

  const results: SpotifySearchItemDTO[] = [];
  for (const item of rawItems) {
    if (!item || typeof item.id !== "string" || typeof item.name !== "string") continue;

    let subtitle = "";
    if (type === "track" && Array.isArray(item.artists)) {
      subtitle = (item.artists as Array<{ name?: string }>)
        .map((a) => a.name ?? "")
        .filter(Boolean)
        .join(", ");
    } else if (type === "audiobook" && Array.isArray(item.authors)) {
      subtitle = (item.authors as Array<{ name?: string }>)
        .map((a) => a.name ?? "")
        .filter(Boolean)
        .join(", ");
    } else if (typeof item.publisher === "string") {
      subtitle = item.publisher;
    } else if (item.owner && typeof (item.owner as { display_name?: string }).display_name === "string") {
      subtitle = (item.owner as { display_name: string }).display_name;
    } else if (typeof item.description === "string") {
      subtitle = item.description.slice(0, 90);
    }

    const images =
      (Array.isArray(item.images) ? item.images : null) ??
      (item.album && Array.isArray((item.album as { images?: unknown[] }).images)
        ? (item.album as { images: unknown[] }).images
        : null);
    const firstImg = images?.[0] as { url?: string } | undefined;
    const extUrls = item.external_urls as { spotify?: string } | undefined;

    results.push({
      id: item.id,
      type,
      title: item.name,
      subtitle: subtitle || type,
      imageUrl: firstImg?.url ?? null,
      previewUrl:
        typeof item.preview_url === "string"
          ? item.preview_url
          : typeof item.audio_preview_url === "string"
            ? item.audio_preview_url
            : null,
      spotifyUrl: extUrls?.spotify ?? `https://open.spotify.com/${type}/${item.id}`,
      embedUrl: `https://open.spotify.com/embed/${type}/${item.id}?utm_source=generator&theme=0`,
      durationMs: typeof item.duration_ms === "number" ? item.duration_ms : null,
    });
  }

  return results;
}
