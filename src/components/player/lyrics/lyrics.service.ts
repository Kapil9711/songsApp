export type LrcLine = {
  timeSeconds: number;
  text: string;
};

export type LrclibRecord = {
  id: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};

export type LyricsQuery = {
  title: string;
  artist: string;
  album?: string;
  durationSeconds?: number;
};

export type LyricsStatus =
  | "idle"
  | "loading"
  | "found"
  | "instrumental"
  | "not_found"
  | "error";

export type LyricsResult = {
  status: Exclude<LyricsStatus, "idle" | "loading">;
  trackName?: string;
  artistName?: string;
  syncedLines: LrcLine[];
  plainLyrics: string | null;
  errorMessage?: string;
};

const LRCLIB_BASE_URL = "https://lrclib.net/api";
const LRCLIB_USER_AGENT = "Riffly v1.0 (https://github.com/riffly)";
const MAX_CACHE_ENTRIES = 50;

const lyricsCache = new Map<string, LyricsResult>();

/**
 * Normalizes a song title by stripping common streaming metadata suffixes
 * such as "(From '...')", "[Remix]", "(feat. ...)", or trailing "- Live".
 */
export function cleanTrackTitle(title: string): string {
  return title
    .replace(/\s*\((?:from|feat\.?|ft\.?|with|remastered|deluxe|bonus|live)[^)]*\)/gi, "")
    .replace(/\s*\[(?:from|feat\.?|ft\.?|with|remastered|deluxe|bonus|live)[^\]]*\]/gi, "")
    .replace(/\s+-\s+(?:live|remastered|radio edit|acoustic).*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Extracts the primary artist name from comma-, ampersand-, or feat-separated credits.
 */
export function extractPrimaryArtist(artist: string): string {
  const withoutFeat = artist.split(/\s+(?:feat\.?|ft\.?|featuring)\s+/i)[0] ?? artist;
  const primary = withoutFeat.split(/[,&]/)[0] ?? withoutFeat;
  return primary.trim();
}

/**
 * Parses LRC-formatted synced lyrics (`[mm:ss.xx] line`) into a sorted array of timed lines.
 * Supports multiple timestamps on the same line and skips empty/metadata-only tags.
 */
export function parseLrcLyrics(lrc: string | null | undefined): LrcLine[] {
  if (!lrc) return [];

  const lines: LrcLine[] = [];
  const timestampRegex = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const rawLine of lrc.split(/\r?\n/)) {
    const matches = Array.from(rawLine.matchAll(timestampRegex));
    if (matches.length === 0) continue;

    const text = rawLine.replace(timestampRegex, "").trim();
    if (!text) continue;

    for (const match of matches) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fractionRaw = match[3] ?? "0";
      const fraction =
        fractionRaw.length === 3
          ? Number(fractionRaw) / 1000
          : Number(fractionRaw) / 100;

      if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) continue;

      lines.push({
        timeSeconds: minutes * 60 + seconds + fraction,
        text,
      });
    }
  }

  return lines.sort((a, b) => a.timeSeconds - b.timeSeconds);
}

/**
 * Finds the index of the active lyric line for a given playback position using binary search.
 * Returns -1 when playback is before the first lyric timestamp or when lines is empty.
 */
export function findActiveLyricIndex(
  lines: LrcLine[],
  positionSeconds: number,
): number {
  if (lines.length === 0 || !Number.isFinite(positionSeconds)) return -1;
  if (positionSeconds < lines[0].timeSeconds) return -1;

  let low = 0;
  let high = lines.length - 1;
  let result = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].timeSeconds <= positionSeconds) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return result;
}

function normalizeForCompare(value: string | undefined): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
}

/**
 * Selects the best matching LRCLIB record from search results, preferring
 * synced lyrics, matching title/artist, and close track duration.
 */
export function pickBestSearchMatch(
  results: LrclibRecord[],
  trackName: string,
  artistName: string,
  durationSeconds?: number,
): LrclibRecord | null {
  if (!Array.isArray(results) || results.length === 0) return null;

  const targetTitle = normalizeForCompare(cleanTrackTitle(trackName));
  const targetArtist = normalizeForCompare(extractPrimaryArtist(artistName));

  let bestRecord: LrclibRecord | null = null;
  let bestScore = -Infinity;

  for (const item of results) {
    const hasLyrics = Boolean(
      item.syncedLyrics?.trim() || item.plainLyrics?.trim() || item.instrumental,
    );
    if (!hasLyrics) continue;

    let score = 0;
    if (item.syncedLyrics?.trim()) score += 40;
    else if (item.plainLyrics?.trim()) score += 20;

    const itemTitle = normalizeForCompare(item.trackName);
    const itemArtist = normalizeForCompare(item.artistName);

    if (itemTitle && targetTitle) {
      if (itemTitle === targetTitle) score += 35;
      else if (itemTitle.includes(targetTitle) || targetTitle.includes(itemTitle)) {
        score += 18;
      }
    }

    if (itemArtist && targetArtist) {
      if (itemArtist === targetArtist) score += 25;
      else if (
        itemArtist.includes(targetArtist) ||
        targetArtist.includes(itemArtist)
      ) {
        score += 12;
      }
    }

    if (
      typeof durationSeconds === "number" &&
      durationSeconds > 0 &&
      typeof item.duration === "number" &&
      item.duration > 0
    ) {
      const diff = Math.abs(item.duration - durationSeconds);
      if (diff <= 3) score += 20;
      else if (diff <= 8) score += 10;
      else if (diff > 20) score -= 25;
    }

    if (score > bestScore) {
      bestScore = score;
      bestRecord = item;
    }
  }

  return bestRecord;
}

function toLyricsResult(record: LrclibRecord): LyricsResult {
  if (record.instrumental && !record.syncedLyrics && !record.plainLyrics) {
    return {
      status: "instrumental",
      trackName: record.trackName,
      artistName: record.artistName,
      syncedLines: [],
      plainLyrics: null,
    };
  }

  const syncedLines = parseLrcLyrics(record.syncedLyrics);
  const plainLyrics = record.plainLyrics?.trim() || null;

  if (syncedLines.length === 0 && !plainLyrics) {
    return {
      status: "not_found",
      syncedLines: [],
      plainLyrics: null,
    };
  }

  return {
    status: "found",
    trackName: record.trackName,
    artistName: record.artistName,
    syncedLines,
    plainLyrics,
  };
}

function buildCacheKey(query: LyricsQuery): string {
  const durationKey =
    typeof query.durationSeconds === "number" && query.durationSeconds > 0
      ? Math.round(query.durationSeconds)
      : "";
  return `${query.title.trim().toLowerCase()}::${query.artist.trim().toLowerCase()}::${durationKey}`;
}

function setCache(key: string, value: LyricsResult) {
  if (lyricsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = lyricsCache.keys().next().value;
    if (oldestKey !== undefined) lyricsCache.delete(oldestKey);
  }
  lyricsCache.set(key, value);
}

/**
 * Clears the in-memory lyrics cache (primarily for testing).
 */
export function clearLyricsCache() {
  lyricsCache.clear();
}

/**
 * Fetches lyrics from LRCLIB (`GET /api/get` with fallback to `GET /api/search`).
 * Uses an in-memory cache for found/not_found results and supports AbortSignal cancellation.
 */
export async function fetchTrackLyrics(
  query: LyricsQuery,
  options?: { fetcher?: typeof fetch; signal?: AbortSignal; skipCache?: boolean },
): Promise<LyricsResult> {
  const rawTitle = query.title.trim();
  const rawArtist = query.artist.trim();

  if (!rawTitle) {
    return { status: "not_found", syncedLines: [], plainLyrics: null };
  }

  const cacheKey = buildCacheKey(query);
  if (!options?.skipCache) {
    const cached = lyricsCache.get(cacheKey);
    if (cached) return cached;
  }

  const fetcher = options?.fetcher ?? fetch;
  const headers = {
    "User-Agent": LRCLIB_USER_AGENT,
    "X-User-Agent": LRCLIB_USER_AGENT,
  };

  const cleanedTitle = cleanTrackTitle(rawTitle) || rawTitle;
  const primaryArtist = extractPrimaryArtist(rawArtist) || rawArtist;

  try {
    // 1. Exact match via /api/get
    if (primaryArtist) {
      const exactParams = new URLSearchParams({
        track_name: cleanedTitle,
        artist_name: primaryArtist,
      });
      if (query.album?.trim()) {
        exactParams.set("album_name", query.album.trim());
      }
      if (
        typeof query.durationSeconds === "number" &&
        Number.isFinite(query.durationSeconds) &&
        query.durationSeconds > 10
      ) {
        exactParams.set("duration", String(Math.round(query.durationSeconds)));
      }

      const exactRes = await fetcher(
        `${LRCLIB_BASE_URL}/get?${exactParams.toString()}`,
        { headers, signal: options?.signal },
      );

      if (exactRes.ok) {
        const record = (await exactRes.json()) as LrclibRecord;
        const result = toLyricsResult(record);
        if (result.status !== "not_found") {
          setCache(cacheKey, result);
          return result;
        }
      }
    }

    // 2. Fallback to /api/search
    const searchQuery = [cleanedTitle, primaryArtist].filter(Boolean).join(" ");
    const searchParams = new URLSearchParams({ q: searchQuery });
    const searchRes = await fetcher(
      `${LRCLIB_BASE_URL}/search?${searchParams.toString()}`,
      { headers, signal: options?.signal },
    );

    if (!searchRes.ok) {
      return {
        status: "error",
        syncedLines: [],
        plainLyrics: null,
        errorMessage: `Lyrics lookup failed (${searchRes.status})`,
      };
    }

    const records = (await searchRes.json()) as LrclibRecord[];
    const best = pickBestSearchMatch(
      records,
      cleanedTitle,
      primaryArtist,
      query.durationSeconds,
    );

    if (!best) {
      const notFound: LyricsResult = {
        status: "not_found",
        syncedLines: [],
        plainLyrics: null,
      };
      setCache(cacheKey, notFound);
      return notFound;
    }

    const result = toLyricsResult(best);
    setCache(cacheKey, result);
    return result;
  } catch (error: any) {
    if (error?.name === "AbortError") {
      throw error;
    }
    return {
      status: "error",
      syncedLines: [],
      plainLyrics: null,
      errorMessage: error?.message || "Unable to fetch lyrics",
    };
  }
}
