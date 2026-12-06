import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  cleanTrackTitle,
  clearLyricsCache,
  extractPrimaryArtist,
  fetchTrackLyrics,
  findActiveLyricIndex,
  parseLrcLyrics,
  pickBestSearchMatch,
} from "../lyrics.service.ts";

describe("lyrics.service pure helpers", () => {
  it("cleanTrackTitle strips common streaming suffixes without mangling core title", () => {
    assert.equal(
      cleanTrackTitle('Tum Hi Ho (From "Aashiqui 2")'),
      "Tum Hi Ho",
    );
    assert.equal(
      cleanTrackTitle("Kesariya [feat. Arijit Singh] - Acoustic"),
      "Kesariya",
    );
    assert.equal(cleanTrackTitle("Bohemian Rhapsody"), "Bohemian Rhapsody");
  });

  it("extractPrimaryArtist returns the first artist", () => {
    assert.equal(extractPrimaryArtist("Arijit Singh, Mithoon"), "Arijit Singh");
    assert.equal(
      extractPrimaryArtist("Pritam feat. Arijit Singh"),
      "Pritam",
    );
    assert.equal(extractPrimaryArtist("  Sonu Nigam  "), "Sonu Nigam");
  });

  it("parseLrcLyrics parses timestamps, multi-tag lines, and sorts chronologically", () => {
    const lrc = [
      "[ar:Arijit Singh]",
      "[00:25.50][01:10.00]Tum hi ho",
      "[00:12.34]Hum tere bin ab reh nahi sakte",
      "[00:18.000]   ",
    ].join("\n");

    const parsed = parseLrcLyrics(lrc);
    assert.deepEqual(parsed, [
      { timeSeconds: 12.34, text: "Hum tere bin ab reh nahi sakte" },
      { timeSeconds: 25.5, text: "Tum hi ho" },
      { timeSeconds: 70, text: "Tum hi ho" },
    ]);
  });

  it("parseLrcLyrics handles empty or null input safely", () => {
    assert.deepEqual(parseLrcLyrics(null), []);
    assert.deepEqual(parseLrcLyrics(""), []);
  });

  it("findActiveLyricIndex handles before-start, exact, between-lines, and empty cases", () => {
    const lines = [
      { timeSeconds: 10, text: "Line 1" },
      { timeSeconds: 20, text: "Line 2" },
      { timeSeconds: 30, text: "Line 3" },
    ];

    assert.equal(findActiveLyricIndex([], 15), -1);
    assert.equal(findActiveLyricIndex(lines, 5), -1);
    assert.equal(findActiveLyricIndex(lines, 10), 0);
    assert.equal(findActiveLyricIndex(lines, 24.9), 1);
    assert.equal(findActiveLyricIndex(lines, 45), 2);
  });

  it("pickBestSearchMatch prefers synced lyrics and close duration", () => {
    const candidates = [
      {
        id: 1,
        trackName: "Tum Hi Ho",
        artistName: "Arijit Singh",
        duration: 262,
        plainLyrics: "Plain only",
        syncedLyrics: null,
      },
      {
        id: 2,
        trackName: "Tum Hi Ho",
        artistName: "Arijit Singh",
        duration: 261,
        plainLyrics: "Plain",
        syncedLyrics: "[00:10.00]Tum hi ho",
      },
    ];

    const best = pickBestSearchMatch(candidates, "Tum Hi Ho", "Arijit Singh", 262);
    assert.equal(best?.id, 2);
  });
});

describe("fetchTrackLyrics", () => {
  afterEach(() => {
    clearLyricsCache();
  });

  it("uses /api/get first and returns synced lyrics when available", async () => {
    const calls = [];
    const mockFetch = async (input) => {
      calls.push(String(input));
      return new Response(
        JSON.stringify({
          id: 10,
          trackName: "Tum Hi Ho",
          artistName: "Arijit Singh",
          syncedLyrics: "[00:12.00]Hum tere bin",
          plainLyrics: "Hum tere bin",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await fetchTrackLyrics(
      { title: "Tum Hi Ho", artist: "Arijit Singh", durationSeconds: 262 },
      { fetcher: mockFetch },
    );

    assert.equal(calls.length, 1);
    assert.match(calls[0], /\/api\/get\?/);
    assert.equal(result.status, "found");
    assert.equal(result.syncedLines.length, 1);
    assert.equal(result.syncedLines[0].text, "Hum tere bin");
  });

  it("falls back to /api/search when /api/get returns 404", async () => {
    const calls = [];
    const mockFetch = async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("/api/get")) {
        return new Response(JSON.stringify({ message: "Not found" }), {
          status: 404,
        });
      }
      return new Response(
        JSON.stringify([
          {
            id: 99,
            trackName: "Kesariya",
            artistName: "Arijit Singh",
            duration: 268,
            plainLyrics: "Kesariya tera ishq hai piya",
            syncedLyrics: null,
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await fetchTrackLyrics(
      { title: "Kesariya (From Brahmastra)", artist: "Arijit Singh, Pritam" },
      { fetcher: mockFetch },
    );

    assert.equal(calls.length, 2);
    assert.match(calls[1], /\/api\/search\?/);
    assert.equal(result.status, "found");
    assert.equal(result.syncedLines.length, 0);
    assert.equal(result.plainLyrics, "Kesariya tera ishq hai piya");
  });

  it("handles instrumental tracks and empty titles", async () => {
    const emptyResult = await fetchTrackLyrics({ title: "  ", artist: "Artist" });
    assert.equal(emptyResult.status, "not_found");

    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          id: 5,
          trackName: "Theme",
          artistName: "Composer",
          instrumental: true,
        }),
        { status: 200 },
      );

    const instResult = await fetchTrackLyrics(
      { title: "Theme", artist: "Composer" },
      { fetcher: mockFetch },
    );
    assert.equal(instResult.status, "instrumental");
  });

  it("returns error status on network failure", async () => {
    const mockFetch = async () => {
      throw new Error("Network offline");
    };

    const result = await fetchTrackLyrics(
      { title: "Song", artist: "Artist" },
      { fetcher: mockFetch },
    );

    assert.equal(result.status, "error");
    assert.equal(result.errorMessage, "Network offline");
  });
});
