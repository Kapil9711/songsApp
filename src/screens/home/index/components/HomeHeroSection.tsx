import { withOpacity } from "@/screens/auth";
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { handleSongPlay } from "@/utils/handleSongPlay";

import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Play, Search, Shuffle, Volume2 } from "lucide-react-native";
import { ReactNode, memo, useCallback, useMemo } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

export const HOME_LARGE_BREAKPOINT = 768;

/**
 * Returns a time-appropriate greeting string for the given hour (0-23).
 */
export const getTimeGreeting = (hour: number = new Date().getHours()): string => {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 22) return "Good evening";
  return "Late night vibes";
};

/**
 * Normalizes a raw song item into displayable metadata.
 */
export const extractSongMeta = (item: any) => {
  const image: string | undefined =
    item?.image?.[2]?.url ?? item?.image?.[1]?.url ?? item?.image?.[0]?.url;

  const artist = Array.isArray(item?.artists?.primary)
    ? item.artists.primary.map((a: any) => a.name).join(", ")
    : "Unknown artist";

  return {
    id: String(item?.id ?? ""),
    title: String(item?.name ?? "Unknown"),
    artist,
    image,
  };
};

interface HomeHeroSectionProps {
  tracks: any[];
  middleSlot?: ReactNode;
}

const HomeHeroSection = ({ tracks, middleSlot }: HomeHeroSectionProps) => {
  const { Theme } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);
  const styles = useStyles(isLargeScreen);

  const greeting = useMemo(() => getTimeGreeting(), []);
  const spotlightTrack = tracks?.[0];
  const quickPicks = useMemo(() => (tracks ?? []).slice(0, 6), [tracks]);

  const handleShufflePlay = useCallback(() => {
    if (!tracks?.length) return;
    const randomIndex = Math.floor(Math.random() * tracks.length);
    handleSongPlay(randomIndex, tracks, true);
  }, [tracks]);

  const spotlightMeta = useMemo(
    () => (spotlightTrack ? extractSongMeta(spotlightTrack) : null),
    [spotlightTrack],
  );
  const isSpotlightPlaying =
    Boolean(spotlightMeta?.id) && activeMediaId === spotlightMeta?.id;

  return (
    <View style={styles.wrapper}>
      {/* Top Header */}
      <View style={styles.topBar}>
        <View style={styles.greetingBlock}>
          <View style={styles.eyebrowPill}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrowText}>RIFFLY DISCOVER</Text>
          </View>
          <Text style={styles.greeting}>{greeting}</Text>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={handleShufflePlay}
            disabled={!tracks?.length}
            style={({ pressed }) => [
              styles.iconActionButton,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Shuffle play trending"
          >
            <Shuffle size={18} color={Theme.colors.text} />
          </Pressable>

          <Pressable
            onPress={() => router.push("/(drawer)/(tabs)/search" as any)}
            style={({ pressed }) => [
              styles.searchActionButton,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Search music"
          >
            <Search size={16} color={Theme.colors.background} />
            {isLargeScreen ? (
              <Text style={styles.searchActionText}>Search</Text>
            ) : null}
          </Pressable>
        </View>
      </View>

      {middleSlot}

      {/* Bento Hero: Featured Spotlight + Quick Picks */}
      {spotlightMeta ? (
        <View style={styles.bentoGrid}>
          {/* Featured Spotlight Card */}
          <LinearGradient
            colors={[
              withOpacity(Theme.colors.primary, 0.22),
              withOpacity(Theme.colors.primary, 0.05),
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.spotlightCard}
          >
            <View style={styles.spotlightHeader}>
              <View style={styles.spotlightBadge}>
                <Text style={styles.spotlightBadgeText}>FEATURED TRACK</Text>
              </View>
            </View>

            <View style={styles.spotlightBody}>
              {spotlightMeta.image ? (
                <Image
                  source={{ uri: spotlightMeta.image }}
                  style={styles.spotlightArt}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.spotlightArtPlaceholder} />
              )}

              <View style={styles.spotlightInfo}>
                <Text numberOfLines={2} style={styles.spotlightTitle}>
                  {spotlightMeta.title}
                </Text>
                <Text numberOfLines={1} style={styles.spotlightArtist}>
                  {spotlightMeta.artist}
                </Text>

                <Pressable
                  onPress={() => handleSongPlay(0, tracks, true)}
                  style={({ pressed }) => [
                    styles.playNowButton,
                    pressed && styles.pressed,
                  ]}
                >
                  {isSpotlightPlaying ? (
                    <Volume2 size={15} color={Theme.colors.background} />
                  ) : (
                    <Play
                      size={15}
                      color={Theme.colors.background}
                      fill={Theme.colors.background}
                    />
                  )}
                  <Text style={styles.playNowText}>
                    {isSpotlightPlaying ? "Playing" : "Play Now"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </LinearGradient>

          {/* Quick Picks Grid */}
          <View style={styles.quickPicksCard}>
            <View style={styles.quickPicksHeader}>
              <Text style={styles.quickPicksHeading}>Quick Picks</Text>
              <Text style={styles.quickPicksSub}>Jump right in</Text>
            </View>

            <View style={styles.quickPicksGrid}>
              {quickPicks.map((item, index) => {
                const meta = extractSongMeta(item);
                const isPlaying = Boolean(meta.id) && activeMediaId === meta.id;

                return (
                  <Pressable
                    key={meta.id || `qp-${index}`}
                    onPress={() => handleSongPlay(index, tracks, true)}
                    style={({ pressed }) => [
                      styles.quickPickTile,
                      isPlaying && styles.quickPickTileActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    {meta.image ? (
                      <Image
                        source={{ uri: meta.image }}
                        style={styles.quickPickImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.quickPickImagePlaceholder} />
                    )}

                    <View style={styles.quickPickMeta}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.quickPickTitle,
                          isPlaying && styles.quickPickTitleActive,
                        ]}
                      >
                        {meta.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.quickPickArtist}>
                        {meta.artist}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
};

export const MemoizedHomeHeroSection = memo(HomeHeroSection);

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        wrapper: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          paddingTop: 10,
          gap: 18,
        },

        topBar: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        },

        greetingBlock: {
          flex: 1,
          gap: 6,
        },

        eyebrowPill: {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        eyebrowDot: {
          width: 6,
          height: 6,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        eyebrowText: {
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 1.2,
          color: Theme.colors.primary,
        },

        greeting: {
          fontSize: isLargeScreen ? 32 : 26,
          fontWeight: "800",
          letterSpacing: -0.6,
          color: Theme.colors.text,
        },

        actionRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        },

        iconActionButton: {
          width: 42,
          height: 42,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.06),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          alignItems: "center",
          justifyContent: "center",
        },

        searchActionButton: {
          height: 42,
          paddingHorizontal: isLargeScreen ? 16 : 13,
          borderRadius: 14,
          backgroundColor: Theme.colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        },

        searchActionText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        bentoGrid: {
          flexDirection: isLargeScreen ? "row" : "column",
          gap: 16,
          alignItems: "stretch",
        },

        spotlightCard: {
          flex: isLargeScreen ? 1 : undefined,
          borderRadius: 24,
          padding: isLargeScreen ? 22 : 18,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          justifyContent: "space-between",
          gap: 16,
        },

        spotlightHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        spotlightBadge: {
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        spotlightBadgeText: {
          fontSize: 10,
          fontWeight: "700",
          letterSpacing: 1,
          color: Theme.colors.primary,
        },

        spotlightBody: {
          flexDirection: "row",
          alignItems: "center",
          gap: 16,
        },

        spotlightArt: {
          width: isLargeScreen ? 112 : 88,
          height: isLargeScreen ? 112 : 88,
          borderRadius: 18,
        },

        spotlightArtPlaceholder: {
          width: isLargeScreen ? 112 : 88,
          height: isLargeScreen ? 112 : 88,
          borderRadius: 18,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        spotlightInfo: {
          flex: 1,
          gap: 6,
          alignItems: "flex-start",
        },

        spotlightTitle: {
          fontSize: isLargeScreen ? 20 : 17,
          fontWeight: "800",
          color: Theme.colors.text,
          letterSpacing: -0.3,
        },

        spotlightArtist: {
          fontSize: 13,
          color: withOpacity(Theme.colors.text, 0.72),
        },

        playNowButton: {
          marginTop: 6,
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          paddingHorizontal: 14,
          paddingVertical: 9,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        playNowText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        quickPicksCard: {
          flex: isLargeScreen ? 1.35 : undefined,
          borderRadius: 24,
          padding: isLargeScreen ? 18 : 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.035),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          gap: 12,
        },

        quickPicksHeader: {
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          paddingHorizontal: 4,
        },

        quickPicksHeading: {
          fontSize: 15,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        quickPicksSub: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.58),
        },

        quickPicksGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
        },

        quickPickTile: {
          width: isLargeScreen ? "48.8%" : "48.3%",
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 8,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.07),
        },

        quickPickTileActive: {
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderColor: withOpacity(Theme.colors.primary, 0.35),
        },

        quickPickImage: {
          width: 44,
          height: 44,
          borderRadius: 10,
        },

        quickPickImagePlaceholder: {
          width: 44,
          height: 44,
          borderRadius: 10,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        quickPickMeta: {
          flex: 1,
          gap: 2,
        },

        quickPickTitle: {
          fontSize: 13,
          fontWeight: "600",
          color: Theme.colors.text,
        },

        quickPickTitleActive: {
          color: Theme.colors.primary,
          fontWeight: "700",
        },

        quickPickArtist: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.62),
        },

        pressed: {
          opacity: 0.85,
        },
      }),
    [Theme, isLargeScreen],
  );
};
