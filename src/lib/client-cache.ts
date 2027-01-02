"use client";

interface SettingsCacheEntry {
  data: any;
  expiresAt: number;
}

const TTL_MS = 60_000;
let cachedEntry: SettingsCacheEntry | null = null;
let inFlightPromise: Promise<any> | null = null;

/**
 * Deduplicates concurrent client-side fetches to `/api/settings` across
 * `useCart`, `Footer`, and `SocialMediaDock`, keeping live updates fresh within 60s.
 */
export async function getCachedSettings(): Promise<any | null> {
  if (typeof window === "undefined") return null;

  const now = Date.now();
  if (cachedEntry && cachedEntry.expiresAt > now) {
    return cachedEntry.data;
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetch("/api/settings")
    .then(async (r) => {
      if (!r.ok) return null;
      const json = await r.json();
      cachedEntry = { data: json, expiresAt: Date.now() + TTL_MS };
      return json;
    })
    .catch(() => null)
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}
