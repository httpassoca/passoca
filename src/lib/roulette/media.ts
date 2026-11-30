import { getLocale } from "$lib/paraglide/runtime";
import { normalizeBase } from "./client";
import type {
  MediaDetailsData,
  MediaSummary,
  MediaType,
  MediaWarningsData,
  YtsAvailabilityData,
} from "./types";

// TMDB image CDN — sizes used across the roulette UI.
const IMG_BASE = "https://image.tmdb.org/t/p/";
export type PosterSize = "w92" | "w342";
/** Backdrop (landscape) sizes: w780 as wheel-wedge art, w1280 fullscreen. */
export type TmdbImgSize = PosterSize | "w780" | "w1280";

export function tmdbImg(path: string, size: TmdbImgSize): string {
  return `${IMG_BASE}${size}${path}`;
}

/** TMDB language for the current site locale. */
export function mediaLang(): string {
  return getLocale() === "pt-BR" ? "pt-BR" : "en-US";
}

/** Whether the API has a TMDB token configured; false on any failure. */
export async function fetchMediaStatus(apiUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${normalizeBase(apiUrl)}/roulette/media/status`);
    if (!res.ok) return false;
    return Boolean((await res.json())?.enabled);
  } catch {
    return false;
  }
}

export async function searchMedia(
  apiUrl: string,
  q: string,
  signal?: AbortSignal
): Promise<MediaSummary[]> {
  const params = new URLSearchParams({ q, lang: mediaLang() });
  const res = await fetch(`${normalizeBase(apiUrl)}/roulette/media/search?${params}`, { signal });
  if (!res.ok) throw new Error("media search failed");
  return (await res.json())?.results ?? [];
}

export async function fetchMediaDetails(
  apiUrl: string,
  type: MediaType,
  id: number
): Promise<MediaDetailsData> {
  const res = await fetch(
    `${normalizeBase(apiUrl)}/roulette/media/${type}/${id}?lang=${mediaLang()}`
  );
  if (!res.ok) throw new Error("media details failed");
  return res.json();
}

/**
 * Does the Dog Die warnings for a title. Resolves `null` when the API has no
 * DDD key (503) so callers hide the section; throws on any other failure.
 * No `lang`: DDD topic names are English only.
 */
export async function fetchMediaWarnings(
  apiUrl: string,
  type: MediaType,
  id: number
): Promise<MediaWarningsData | null> {
  const res = await fetch(`${normalizeBase(apiUrl)}/roulette/media/${type}/${id}/warnings`);
  if (res.status === 503) return null;
  if (!res.ok) throw new Error("media warnings failed");
  return res.json();
}

/**
 * YTS availability for a movie (TMDB id → IMDb id → YTS, via the API proxy).
 * Movies only — YTS has no TV. Throws on failure so callers can show an error.
 */
export async function fetchYtsAvailability(
  apiUrl: string,
  tmdbId: number
): Promise<YtsAvailabilityData> {
  const res = await fetch(`${normalizeBase(apiUrl)}/roulette/media/movie/${tmdbId}/yts`);
  if (!res.ok) throw new Error("yts lookup failed");
  return res.json();
}
