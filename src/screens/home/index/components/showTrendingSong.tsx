import { withOpacity } from "@/screens/auth";
import { useTrendingSongsQuery } from "@/shared/api/api.queries";
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { handleSongPlay } from "@/utils/handleSongPlay";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { ChevronRight, Flame, Play, Volume2 } from "lucide-react-native";
import { memo, useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { HOME_LARGE_BREAKPOINT, extractSongMeta } from "./HomeHeroSection";

type TrendingLang = "all" | "hindi" | "haryanvi" | "punjabi";

const formatRank = (index: number) => String(index + 1).padStart(2, "0");

const ShowTrendingSongs = () => {
  const { Theme } = useTheme();
  const router = useRouter();
  const { data } = useTrendingSongsQuery();
  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;

  // On mobile, default to "hindi" tabbed view to avoid 3 stacked identical lists;
  // on large screens, default to "all" for the 3-column leaderboard.
  const [selectedLang, setSelectedLang] = useState<TrendingLang>(
    isLargeScreen ? "all" : "hindi",
  );
  const styles = useStyles(isLargeScreen);

  const langOptions = useMemo(() => {
    const base: { id: TrendingLang; label: string }[] = [
      { id: "hindi", label: "Hindi" },
      { id: "haryanvi", label: "Haryanvi" },
      { id: "punjabi", label: "Punjabi" },
    ];
    return isLargeScreen
      ? [{ id: "all" as const, label: "All" }, ...base]
      : base;
  }, [isLargeScreen]);

  const effectiveLang: TrendingLang =
    !isLargeScreen && selectedLang === "all" ? "hindi" : selectedLang;

  const charts = useMemo(
    () => [
      { key: "hindi" as const, heading: "Hindi", tracks: data?.hindi ?? [] },
      {
        key: "haryanvi" as const,
        heading: "Haryanvi",
        tracks: data?.haryanvi ?? [],
      },
      {
        key: "punjabi" as const,
        heading: "Punjabi",
        tracks: data?.punjabi ?? [],
      },
    ],
    [data],
  );

  const activeChart = useMemo(
    () => charts.find((c) => c.key === effectiveLang) ?? charts[0],
    [charts, effectiveLang],
  );

  const handleSeeAll = useCallback(
    (heading: string) => {
      router.push({
        pathname: "/(drawer)/(tabs)/home/song",
        params: {
          heading: heading.toLowerCase(),
        },
      });
    },
    [router],
  );

  return (
    <View style={styles.section}>
      {/* Section Header + Language Tabs */}
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <View style={styles.titleRow}>
            <View style={styles.flameBadge}>
              <Flame size={14} color={Theme.colors.primary} />
            </View>
            <Text style={styles.title}>Trending Charts</Text>
          </View>
          <Text style={styles.subtitle}>
            {isLargeScreen && effectiveLang === "all"
              ? "Live top tracks side-by-side"
              : "Most played tracks right now"}
          </Text>
        </View>

        <View style={styles.segmentWrap}>
          {langOptions.map((option) => {
            const active = option.id === effectiveLang;
            return (
              <Pressable
                key={option.id}
                onPress={() => setSelectedLang(option.id)}
                style={({ pressed }) => [
                  styles.segmentButton,
                  active && styles.segmentButtonActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Large Screen 3-Column Leaderboard */}
      {isLargeScreen && effectiveLang === "all" ? (
        <View style={styles.leaderboardColumns}>
          {charts.map((chart) => {
            const topTracks = chart.tracks.slice(0, 5);
            if (!topTracks.length) return null;

            const leader = extractSongMeta(topTracks[0]);
            const isLeaderPlaying =
              Boolean(leader.id) && activeMediaId === leader.id;

            return (
              <View key={chart.key} style={styles.columnCard}>
                <View style={styles.columnHeader}>
                  <View style={styles.columnTitleWrap}>
                    <View style={styles.railAccentBar} />
                    <Text style={styles.columnHeading}>{chart.heading}</Text>
                  </View>

                  <Pressable
                    onPress={() => handleSeeAll(chart.heading)}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.seeAllButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.seeAllText}>See all</Text>
                    <ChevronRight size={14} color={Theme.colors.primary} />
                  </Pressable>
                </View>

                {/* #1 Spotlight inside column */}
                <Pressable
                  onPress={() => handleSongPlay(0, topTracks, true)}
                  style={({ pressed }) => [
                    styles.columnLeader,
                    isLeaderPlaying && styles.chartRowTileActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.leaderRankPill}>
                    <Text style={styles.leaderRankText}>#1</Text>
                  </View>
                  {leader.image ? (
                    <Image
                      source={{ uri: leader.image }}
                      style={styles.leaderArt}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.leaderArtPlaceholder} />
                  )}
                  <View style={styles.rowMeta}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cardTitle,
                        isLeaderPlaying && styles.cardTitleActive,
                      ]}
                    >
                      {leader.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.cardArtist}>
                      {leader.artist}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.rowPlayPill,
                      isLeaderPlaying && styles.rowPlayPillActive,
                    ]}
                  >
                    {isLeaderPlaying ? (
                      <Volume2 size={14} color={Theme.colors.background} />
                    ) : (
                      <Play
                        size={13}
                        color={Theme.colors.text}
                        fill={Theme.colors.text}
                      />
                    )}
                  </View>
                </Pressable>

                {/* #2 - #5 Compact Rows */}
                <View style={styles.columnRows}>
                  {topTracks.slice(1).map((item: any, idx: number) => {
                    const rankIndex = idx + 1;
                    const meta = extractSongMeta(item);
                    const isPlaying =
                      Boolean(meta.id) && activeMediaId === meta.id;

                    return (
                      <Pressable
                        key={meta.id || `${chart.key}-${rankIndex}`}
                        onPress={() =>
                          handleSongPlay(rankIndex, topTracks, true)
                        }
                        style={({ pressed }) => [
                          styles.compactRow,
                          isPlaying && styles.compactRowActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.compactRank}>
                          {formatRank(rankIndex)}
                        </Text>
                        {meta.image ? (
                          <Image
                            source={{ uri: meta.image }}
                            style={styles.compactArt}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.compactArtPlaceholder} />
                        )}
                        <View style={styles.rowMeta}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.cardTitle,
                              isPlaying && styles.cardTitleActive,
                            ]}
                          >
                            {meta.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.cardArtist}>
                            {meta.artist}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        /* Single-Language Ranked Showcase (Mobile & Large-Screen Focused Tab) */
        <View style={styles.singleChartWrap}>
          {activeChart?.tracks?.length ? (
            <>
              {/* #1 Hero Banner */}
              {(() => {
                const topTen = activeChart.tracks.slice(0, 10);
                const topTrack = extractSongMeta(topTen[0]);
                const isTopPlaying =
                  Boolean(topTrack.id) && activeMediaId === topTrack.id;

                return (
                  <View style={styles.singleChartCard}>
                    <LinearGradient
                      colors={[
                        withOpacity(Theme.colors.primary, 0.2),
                        withOpacity(Theme.colors.primary, 0.04),
                      ]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.heroTrackBanner}
                    >
                      <View style={styles.heroBannerLeft}>
                        <View style={styles.heroRankBadge}>
                          <Text style={styles.heroRankBadgeText}>
                            #1 IN {activeChart.heading.toUpperCase()}
                          </Text>
                        </View>
                        <Text numberOfLines={2} style={styles.heroTrackTitle}>
                          {topTrack.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.heroTrackArtist}>
                          {topTrack.artist}
                        </Text>

                        <View style={styles.heroBannerActions}>
                          <Pressable
                            onPress={() => handleSongPlay(0, topTen, true)}
                            style={({ pressed }) => [
                              styles.heroPlayButton,
                              pressed && styles.pressed,
                            ]}
                          >
                            {isTopPlaying ? (
                              <Volume2
                                size={14}
                                color={Theme.colors.background}
                              />
                            ) : (
                              <Play
                                size={14}
                                color={Theme.colors.background}
                                fill={Theme.colors.background}
                              />
                            )}
                            <Text style={styles.heroPlayText}>
                              {isTopPlaying ? "Playing #1" : "Play #1"}
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => handleSeeAll(activeChart.heading)}
                            style={({ pressed }) => [
                              styles.heroSeeAllPill,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text style={styles.heroSeeAllText}>See all</Text>
                            <ChevronRight
                              size={14}
                              color={Theme.colors.primary}
                            />
                          </Pressable>
                        </View>
                      </View>

                      {topTrack.image ? (
                        <Image
                          source={{ uri: topTrack.image }}
                          style={styles.heroBannerArt}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.heroBannerArtPlaceholder} />
                      )}
                    </LinearGradient>

                    {/* Ranked #02 - #07 (or #10 on large screen) */}
                    <View style={styles.rankedGrid}>
                      {topTen
                        .slice(1, isLargeScreen ? 9 : 6)
                        .map((item: any, idx: number) => {
                          const rankIndex = idx + 1;
                          const meta = extractSongMeta(item);
                          const isPlaying =
                            Boolean(meta.id) && activeMediaId === meta.id;

                          return (
                            <Pressable
                              key={meta.id || `${activeChart.key}-${rankIndex}`}
                              onPress={() =>
                                handleSongPlay(rankIndex, topTen, true)
                              }
                              style={({ pressed }) => [
                                styles.chartRowTile,
                                isPlaying && styles.chartRowTileActive,
                                pressed && styles.pressed,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.rowRank,
                                  rankIndex < 3 && styles.rowRankTop,
                                ]}
                              >
                                {formatRank(rankIndex)}
                              </Text>

                              {meta.image ? (
                                <Image
                                  source={{ uri: meta.image }}
                                  style={styles.rowArt}
                                  resizeMode="cover"
                                />
                              ) : (
                                <View style={styles.rowArtPlaceholder} />
                              )}

                              <View style={styles.rowMeta}>
                                <Text
                                  numberOfLines={1}
                                  style={[
                                    styles.cardTitle,
                                    isPlaying && styles.cardTitleActive,
                                  ]}
                                >
                                  {meta.title}
                                </Text>
                                <Text
                                  numberOfLines={1}
                                  style={styles.cardArtist}
                                >
                                  {meta.artist}
                                </Text>
                              </View>

                              <View
                                style={[
                                  styles.rowPlayPill,
                                  isPlaying && styles.rowPlayPillActive,
                                ]}
                              >
                                {isPlaying ? (
                                  <Volume2
                                    size={14}
                                    color={Theme.colors.background}
                                  />
                                ) : (
                                  <Play
                                    size={13}
                                    color={Theme.colors.text}
                                    fill={Theme.colors.text}
                                  />
                                )}
                              </View>
                            </Pressable>
                          );
                        })}
                    </View>
                  </View>
                );
              })()}
            </>
          ) : null}
        </View>
      )}
    </View>
  );
};

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        section: {
          gap: 14,
        },

        headerRow: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: isLargeScreen ? "row" : "column",
          alignItems: isLargeScreen ? "center" : "flex-start",
          justifyContent: "space-between",
          gap: 12,
        },

        titleBlock: {
          gap: 4,
        },

        titleRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },

        flameBadge: {
          width: 26,
          height: 26,
          borderRadius: 8,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
          alignItems: "center",
          justifyContent: "center",
        },

        title: {
          fontSize: isLargeScreen ? 24 : 22,
          fontWeight: "800",
          letterSpacing: -0.5,
          color: Theme.colors.text,
        },

        subtitle: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.62),
        },

        segmentWrap: {
          flexDirection: "row",
          alignItems: "center",
          padding: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          gap: 4,
        },

        segmentButton: {
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 999,
        },

        segmentButtonActive: {
          backgroundColor: Theme.colors.primary,
        },

        segmentText: {
          fontSize: 12,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.72),
        },

        segmentTextActive: {
          color: Theme.colors.background,
          fontWeight: "700",
        },

        // Large Screen 3-Column Leaderboard
        leaderboardColumns: {
          paddingHorizontal: 28,
          flexDirection: "row",
          gap: 14,
          alignItems: "stretch",
        },

        columnCard: {
          flex: 1,
          padding: 16,
          borderRadius: 22,
          backgroundColor: withOpacity(Theme.colors.text, 0.035),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          gap: 12,
        },

        columnHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        columnTitleWrap: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },

        railAccentBar: {
          width: 3,
          height: 15,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        columnHeading: {
          fontSize: 16,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        seeAllButton: {
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
        },

        seeAllText: {
          fontSize: 12,
          fontWeight: "600",
          color: Theme.colors.primary,
        },

        columnLeader: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 10,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
        },

        leaderRankPill: {
          paddingHorizontal: 7,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        leaderRankText: {
          fontSize: 11,
          fontWeight: "800",
          color: Theme.colors.background,
        },

        leaderArt: {
          width: 44,
          height: 44,
          borderRadius: 10,
        },

        leaderArtPlaceholder: {
          width: 44,
          height: 44,
          borderRadius: 10,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        columnRows: {
          gap: 8,
        },

        compactRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingVertical: 6,
          paddingHorizontal: 6,
          borderRadius: 12,
        },

        compactRowActive: {
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
        },

        compactRank: {
          width: 22,
          fontSize: 12,
          fontWeight: "700",
          textAlign: "center",
          color: withOpacity(Theme.colors.text, 0.55),
        },

        compactArt: {
          width: 38,
          height: 38,
          borderRadius: 9,
        },

        compactArtPlaceholder: {
          width: 38,
          height: 38,
          borderRadius: 9,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        // Single-Language Ranked Showcase
        singleChartWrap: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
        },

        singleChartCard: {
          borderRadius: 24,
          padding: isLargeScreen ? 18 : 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.035),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          gap: 14,
        },

        heroTrackBanner: {
          borderRadius: 18,
          padding: isLargeScreen ? 18 : 14,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.22),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        },

        heroBannerLeft: {
          flex: 1,
          gap: 6,
          alignItems: "flex-start",
        },

        heroRankBadge: {
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
        },

        heroRankBadgeText: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 0.9,
          color: Theme.colors.primary,
        },

        heroTrackTitle: {
          fontSize: isLargeScreen ? 19 : 17,
          fontWeight: "800",
          color: Theme.colors.text,
          letterSpacing: -0.3,
        },

        heroTrackArtist: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.72),
        },

        heroBannerActions: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          marginTop: 4,
        },

        heroPlayButton: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 13,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        heroPlayText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        heroSeeAllPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
          paddingHorizontal: 11,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.6),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        heroSeeAllText: {
          fontSize: 12,
          fontWeight: "600",
          color: Theme.colors.primary,
        },

        heroBannerArt: {
          width: isLargeScreen ? 96 : 82,
          height: isLargeScreen ? 96 : 82,
          borderRadius: 16,
        },

        heroBannerArtPlaceholder: {
          width: isLargeScreen ? 96 : 82,
          height: isLargeScreen ? 96 : 82,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        rankedGrid: {
          flexDirection: isLargeScreen ? "row" : "column",
          flexWrap: isLargeScreen ? "wrap" : "nowrap",
          gap: 8,
        },

        chartRowTile: {
          width: isLargeScreen ? "49.4%" : "100%",
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 9,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.07),
        },

        chartRowTileActive: {
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
          borderColor: withOpacity(Theme.colors.primary, 0.38),
        },

        rowRank: {
          width: 24,
          fontSize: 13,
          fontWeight: "800",
          textAlign: "center",
          color: withOpacity(Theme.colors.text, 0.5),
        },

        rowRankTop: {
          color: Theme.colors.primary,
        },

        rowArt: {
          width: 44,
          height: 44,
          borderRadius: 10,
        },

        rowArtPlaceholder: {
          width: 44,
          height: 44,
          borderRadius: 10,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        rowMeta: {
          flex: 1,
          gap: 2,
        },

        cardTitle: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        cardTitleActive: {
          color: Theme.colors.primary,
        },

        cardArtist: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.62),
        },

        rowPlayPill: {
          width: 30,
          height: 30,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.07),
          alignItems: "center",
          justifyContent: "center",
        },

        rowPlayPillActive: {
          backgroundColor: Theme.colors.primary,
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen],
  );
};

export const MemoizedShowTrendingSongs = memo(ShowTrendingSongs);
