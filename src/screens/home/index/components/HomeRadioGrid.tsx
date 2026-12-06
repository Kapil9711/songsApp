import { moodRadioCover } from "@/assets";
import { PRELOADED_RADIO_STATIONS } from "@/data/radio";
import { withOpacity } from "@/screens/auth";
import { usePlayerStore } from "@/store/player.store";
import { useRadioStore } from "@/store/radio.store";
import {
  LanguageFilterMode,
  SongLanguage,
  useSettingsStore,
} from "@/store/settings.store";
import { useTheme } from "@/themes/theme.context";
import { handleSongPlay } from "@/utils/handleSongPlay";
import { LinearGradient } from "expo-linear-gradient";
import {
  ChevronRight,
  CloudRain,
  Disc3,
  Flame,
  Headphones,
  Heart,
  Languages,
  Music2,
  Play,
  Radio,
  Shuffle,
  TrendingUp,
  Volume2,
} from "lucide-react-native";
import { memo, useCallback, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { HOME_CATEGORIES, HomeCategoryOption } from "./HomeFilterBar";
import { HOME_LARGE_BREAKPOINT } from "./HomeHeroSection";
import { MemoizedLiveRadioSection } from "./LiveRadioSection";

/**
 * Returns a new array with items shuffled using Fisher-Yates.
 */
export const shuffleTracks = <T,>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Filters preloaded radio songs according to the user's drawer language settings.
 */
export const filterSongsByLanguage = (
  songs: any[],
  selectedLanguages: SongLanguage[],
  mode: LanguageFilterMode,
): any[] => {
  if (!selectedLanguages.length) {
    return songs;
  }

  const normalizedSet = new Set(selectedLanguages.map((l) => l.toLowerCase()));

  return songs.filter((song) => {
    const lang = String(song?.language ?? "").toLowerCase();
    const isMatch = normalizedSet.has(lang);
    return mode === "include" ? isMatch : !isMatch;
  });
};

const getStationIcon = (id: string) => {
  switch (id) {
    case "chart":
      return TrendingUp;
    case "romance":
      return Heart;
    case "party":
      return Flame;
    case "chill":
      return Headphones;
    case "sad":
      return CloudRain;
    default:
      return Disc3;
  }
};

const ALL_LANGUAGES: SongLanguage[] = [
  "hindi",
  "english",
  "punjabi",
  "haryanvi",
];

const getPlayableLanguageLabels = (
  selectedLanguages: SongLanguage[],
  mode: LanguageFilterMode,
): string[] => {
  if (!selectedLanguages.length) {
    return ["All", "Hindi", "English", "Punjabi", "Haryanvi"];
  }

  const active =
    mode === "include"
      ? selectedLanguages
      : ALL_LANGUAGES.filter((lang) => !selectedLanguages.includes(lang));

  return active.map((l) => l.charAt(0).toUpperCase() + l.slice(1));
};

const FEATURED_LOCAL_IDS = new Set([
  "chill",
  "romance",
  "party",
  "chart",
  "1990s",
  "sad",
]);

interface LocalRadioShowcaseProps {
  featuredOnly?: boolean;
  onOpenRadioTab?: () => void;
}

const LocalRadioShowcase = ({
  featuredOnly = false,
  onOpenRadioTab,
}: LocalRadioShowcaseProps) => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const cols = featuredOnly
    ? width >= 1080
      ? 3
      : 2
    : width >= 1080
      ? 3
      : 2;
  const styles = useStyles(isLargeScreen, cols);

  const activeStationId = useRadioStore((state) => state.activeStationId);
  const setActiveStationId = useRadioStore((state) => state.setActiveStationId);
  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);

  const selectedLanguages = useSettingsStore(
    (state) => state.selectedLanguages,
  );
  const languageFilterMode = useSettingsStore(
    (state) => state.languageFilterMode,
  );

  const radioStations = useMemo(() => {
    const all = HOME_CATEGORIES.filter((c) => Boolean(c.query));
    if (!featuredOnly) return all;
    return all.filter((c) => FEATURED_LOCAL_IDS.has(c.id));
  }, [featuredOnly]);

  const filteredStationsMap = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const station of radioStations) {
      const raw = PRELOADED_RADIO_STATIONS[station.id] ?? [];
      map[station.id] = filterSongsByLanguage(
        raw,
        selectedLanguages,
        languageFilterMode,
      );
    }
    return map;
  }, [radioStations, selectedLanguages, languageFilterMode]);

  const playableLanguageLabels = useMemo(
    () => getPlayableLanguageLabels(selectedLanguages, languageFilterMode),
    [selectedLanguages, languageFilterMode],
  );

  const handlePlayStation = useCallback(
    (station: HomeCategoryOption) => {
      const stationSongs = filteredStationsMap[station.id] ?? [];

      if (stationSongs.length === 0) {
        Alert.alert(
          "No Matching Songs",
          `No songs in ${station.title ?? station.label} Radio match your current language filter (${playableLanguageLabels.join(", ") || "None"}). Update your languages in the drawer menu to listen.`,
        );
        return;
      }

      const shuffled = shuffleTracks(stationSongs);

      if (
        shuffled.length > 1 &&
        activeMediaId &&
        String(shuffled[0]?.id) === String(activeMediaId)
      ) {
        const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
        [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
      }

      setActiveStationId(station.id);
      void handleSongPlay(0, shuffled.slice(0, 100), true);
    },
    [
      filteredStationsMap,
      playableLanguageLabels,
      activeMediaId,
      setActiveStationId,
    ],
  );

  if (featuredOnly) {
    const spotlight =
      radioStations.find((s) => s.id === activeStationId) ?? radioStations[0];
    const otherStations = radioStations.filter((s) => s.id !== spotlight?.id);
    const spotlightCount = spotlight
      ? (filteredStationsMap[spotlight.id]?.length ?? 0)
      : 0;
    const isSpotlightActive =
      Boolean(spotlight) && activeStationId === spotlight?.id;
    const SpotlightIcon = spotlight ? getStationIcon(spotlight.id) : Radio;

    return (
      <View style={styles.homeFeaturedWrapper}>
        <LinearGradient
          colors={[
            withOpacity(Theme.colors.primary, 0.18),
            withOpacity(Theme.colors.text, 0.03),
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.homeStageCard}
        >
          <View style={styles.sectionHeader}>
            <View style={styles.stageTitleRow}>
              <View style={styles.stageBadge}>
                <Radio size={13} color={Theme.colors.primary} />
                <Text style={styles.stageBadgeText}>RIFFLY RADIO</Text>
              </View>
              <Text style={styles.stageHeading}>Instant Mood Mixes</Text>
            </View>

            {onOpenRadioTab ? (
              <Pressable
                onPress={onOpenRadioTab}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.seeAllPill,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.seeAllText}>All stations</Text>
                <ChevronRight size={14} color={Theme.colors.primary} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.stageBento}>
            {spotlight ? (
              <Pressable
                onPress={() => handlePlayStation(spotlight)}
                style={({ pressed }) => [
                  styles.stageSpotlight,
                  isSpotlightActive && styles.cardActive,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.stageSpotTop}>
                  <View style={styles.stageSpotArtWrap}>
                    <Image
                      source={moodRadioCover}
                      style={styles.cardArt}
                      resizeMode="cover"
                    />
                    <View
                      style={[
                        styles.iconOverlay,
                        isSpotlightActive && styles.iconOverlayActive,
                      ]}
                    >
                      <SpotlightIcon
                        size={14}
                        color={
                          isSpotlightActive
                            ? Theme.colors.background
                            : Theme.colors.primary
                        }
                      />
                    </View>
                  </View>

                  <View style={styles.stageSpotCopy}>
                    <View style={styles.onAirPill}>
                      <Volume2 size={10} color={Theme.colors.background} />
                      <Text style={styles.onAirText}>
                        {isSpotlightActive ? "ON AIR" : "TOP VIBE"}
                      </Text>
                    </View>
                    <Text numberOfLines={1} style={styles.stageSpotTitle}>
                      {spotlight.title ?? spotlight.label} Radio
                    </Text>
                    <Text numberOfLines={1} style={styles.countText}>
                      {spotlightCount.toLocaleString()} songs ready
                    </Text>
                  </View>
                </View>

                <View style={styles.stagePlayBtn}>
                  <Shuffle size={14} color={Theme.colors.background} />
                  <Text style={styles.stagePlayText}>
                    {isSpotlightActive ? "Reshuffle Mix" : "Shuffle & Play"}
                  </Text>
                </View>
              </Pressable>
            ) : null}

            <View style={styles.stageTilesGrid}>
              {otherStations.map((station) => {
                const Icon = getStationIcon(station.id);
                const count = filteredStationsMap[station.id]?.length ?? 0;
                const isActive = activeStationId === station.id;

                return (
                  <Pressable
                    key={station.id}
                    onPress={() => handlePlayStation(station)}
                    style={({ pressed }) => [
                      styles.stageMiniTile,
                      isActive && styles.cardActive,
                      count === 0 && styles.cardMuted,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.stageMiniIcon,
                        isActive && styles.iconOverlayActive,
                      ]}
                    >
                      <Icon
                        size={15}
                        color={
                          isActive
                            ? Theme.colors.background
                            : Theme.colors.primary
                        }
                      />
                    </View>
                    <View style={styles.stageMiniCopy}>
                      <Text numberOfLines={1} style={styles.stageMiniTitle}>
                        {station.title ?? station.label}
                      </Text>
                      <Text numberOfLines={1} style={styles.stageMiniCount}>
                        {count.toLocaleString()} songs
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.stationsColumn}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Shuffle size={14} color={Theme.colors.primary} />
          <Text style={styles.sectionTitle}>LOCAL MIXES · OFFLINE SHUFFLE</Text>
        </View>
        <View style={styles.offlineBadge}>
          <Text style={styles.offlineBadgeText}>INSTANT</Text>
        </View>
      </View>

      <View style={styles.grid}>
        {radioStations.map((station) => {
          const Icon = getStationIcon(station.id);
          const filteredCount = filteredStationsMap[station.id]?.length ?? 0;
          const isActive = activeStationId === station.id;
          const isEmpty = filteredCount === 0;

          return (
            <Pressable
              key={station.id}
              onPress={() => handlePlayStation(station)}
              style={({ pressed }) => [
                styles.card,
                isActive && styles.cardActive,
                isEmpty && styles.cardMuted,
                pressed && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={[
                  withOpacity(Theme.colors.primary, isActive ? 0.28 : 0.14),
                  withOpacity(Theme.colors.text, 0.03),
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.cardArtWrap}>
                    <Image
                      source={moodRadioCover}
                      style={styles.cardArt}
                      resizeMode="cover"
                    />
                    <View
                      style={[
                        styles.iconOverlay,
                        isActive && styles.iconOverlayActive,
                      ]}
                    >
                      <Icon
                        size={13}
                        color={
                          isActive
                            ? Theme.colors.background
                            : Theme.colors.primary
                        }
                      />
                    </View>
                  </View>

                  {isActive ? (
                    <View style={styles.onAirPill}>
                      <Volume2 size={11} color={Theme.colors.background} />
                      <Text style={styles.onAirText}>ON AIR</Text>
                    </View>
                  ) : (
                    <View style={styles.playBadge}>
                      {filteredCount > 0 ? (
                        <Shuffle size={13} color={Theme.colors.primary} />
                      ) : (
                        <Play
                          size={13}
                          color={Theme.colors.primary}
                          fill={Theme.colors.primary}
                        />
                      )}
                    </View>
                  )}
                </View>

                <View style={styles.cardCopy}>
                  <Text numberOfLines={1} style={styles.cardTitle}>
                    {station.title ?? station.label} Radio
                  </Text>
                  <View style={styles.countPill}>
                    <Music2 size={10} color={Theme.colors.primary} />
                    <Text numberOfLines={1} style={styles.countText}>
                      {filteredCount.toLocaleString()}{" "}
                      {filteredCount === 1 ? "song" : "songs"}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

export const MemoizedLocalRadioShowcase = memo(LocalRadioShowcase);

type RadioMode = "live" | "local";

const HomeRadioGrid = () => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const styles = useStyles(isLargeScreen, 2);
  const [mobileMode, setMobileMode] = useState<RadioMode>("live");

  const selectedLanguages = useSettingsStore(
    (state) => state.selectedLanguages,
  );
  const languageFilterMode = useSettingsStore(
    (state) => state.languageFilterMode,
  );

  const playableLanguageLabels = useMemo(
    () => getPlayableLanguageLabels(selectedLanguages, languageFilterMode),
    [selectedLanguages, languageFilterMode],
  );

  return (
    <View style={styles.root}>
      {/* Page Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <View style={styles.eyebrowPill}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrowText}>RIFFLY RADIO</Text>
          </View>
          <Text style={styles.title}>
            Radio<Text style={styles.dot}>.</Text>
          </Text>
          <Text style={styles.subtitle}>
            Switch between real-time Akashvani FM and offline shuffled mixes
          </Text>
        </View>

        <View style={styles.languageWrap}>
          <View style={styles.languageHeader}>
            <Languages size={13} color={Theme.colors.primary} />
            <Text style={styles.languageHeaderLabel}>
              LOCAL MIX LANGUAGES
            </Text>
          </View>
          <View style={styles.languageChips}>
            {playableLanguageLabels.length > 0 ? (
              playableLanguageLabels.map((label) => (
                <View key={label} style={styles.languageChip}>
                  <Text style={styles.languageChipText}>{label}</Text>
                </View>
              ))
            ) : (
              <View style={styles.languageChip}>
                <Text style={styles.languageChipText}>None</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Mobile Mode Switcher: Clear separation between Live FM & Local Mixes */}
      {!isLargeScreen ? (
        <View style={styles.modeSwitcher}>
          <Pressable
            onPress={() => setMobileMode("live")}
            style={({ pressed }) => [
              styles.modeTab,
              mobileMode === "live" && styles.modeTabActive,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.modeLiveDot} />
            <View style={styles.modeCopy}>
              <Text
                style={[
                  styles.modeTitle,
                  mobileMode === "live" && styles.modeTitleActive,
                ]}
              >
                Live FM
              </Text>
              <Text
                style={[
                  styles.modeSub,
                  mobileMode === "live" && styles.modeSubActive,
                ]}
              >
                Real-time Akashvani
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setMobileMode("local")}
            style={({ pressed }) => [
              styles.modeTab,
              mobileMode === "local" && styles.modeTabActive,
              pressed && styles.pressed,
            ]}
          >
            <Shuffle
              size={14}
              color={
                mobileMode === "local"
                  ? Theme.colors.background
                  : Theme.colors.primary
              }
            />
            <View style={styles.modeCopy}>
              <Text
                style={[
                  styles.modeTitle,
                  mobileMode === "local" && styles.modeTitleActive,
                ]}
              >
                Local Mixes
              </Text>
              <Text
                style={[
                  styles.modeSub,
                  mobileMode === "local" && styles.modeSubActive,
                ]}
              >
                Preloaded shuffle
              </Text>
            </View>
          </Pressable>
        </View>
      ) : null}

      {/* Large Screen: Distinct Side-by-Side Panels; Mobile: Focused Active Mode */}
      {isLargeScreen ? (
        <View style={styles.workspace}>
          <View style={styles.livePanel}>
            <MemoizedLiveRadioSection />
          </View>

          <View style={styles.localPanel}>
            <MemoizedLocalRadioShowcase />
          </View>
        </View>
      ) : mobileMode === "live" ? (
        <View style={styles.livePanel}>
          <MemoizedLiveRadioSection />
        </View>
      ) : (
        <View style={styles.localPanel}>
          <MemoizedLocalRadioShowcase />
        </View>
      )}
    </View>
  );
};

export const MemoizedHomeRadioGrid = memo(HomeRadioGrid);

const useStyles = (isLargeScreen: boolean, cols: number) => {
  const { Theme } = useTheme();
  const cardWidth = cols === 3 ? "32.3%" : "48.6%";

  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          paddingHorizontal: isLargeScreen ? 24 : 12,
          gap: 20,
        },

        homeFeaturedWrapper: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          paddingTop: 8,
        },

        homeStageCard: {
          borderRadius: 24,
          padding: isLargeScreen ? 20 : 14,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          gap: 14,
        },

        stageTitleRow: {
          gap: 6,
        },

        stageBadge: {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          gap: 6,
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        stageBadgeText: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 1,
          color: Theme.colors.primary,
        },

        stageHeading: {
          fontSize: isLargeScreen ? 20 : 18,
          fontWeight: "800",
          color: Theme.colors.text,
          letterSpacing: -0.3,
        },

        seeAllPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 3,
          paddingHorizontal: 11,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        stageBento: {
          flexDirection: isLargeScreen ? "row" : "column",
          gap: 12,
          alignItems: "stretch",
        },

        stageSpotlight: {
          flex: isLargeScreen ? 0.95 : undefined,
          padding: 14,
          borderRadius: 18,
          backgroundColor: withOpacity(Theme.colors.background, 0.62),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          justifyContent: "space-between",
          gap: 12,
        },

        stageSpotTop: {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        },

        stageSpotArtWrap: {
          position: "relative",
          width: 62,
          height: 62,
          borderRadius: 15,
          overflow: "hidden",
        },

        stageSpotCopy: {
          flex: 1,
          gap: 4,
          alignItems: "flex-start",
        },

        stageSpotTitle: {
          fontSize: 16,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        stagePlayBtn: {
          height: 40,
          borderRadius: 12,
          backgroundColor: Theme.colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 7,
        },

        stagePlayText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        stageTilesGrid: {
          flex: isLargeScreen ? 1.3 : undefined,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        stageMiniTile: {
          width: "48.6%",
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 10,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.background, 0.58),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
        },

        stageMiniIcon: {
          width: 34,
          height: 34,
          borderRadius: 10,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          alignItems: "center",
          justifyContent: "center",
        },

        stageMiniCopy: {
          flex: 1,
          gap: 1,
        },

        stageMiniTitle: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        stageMiniCount: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.62),
        },

        headerRow: {
          flexDirection: isLargeScreen ? "row" : "column",
          alignItems: isLargeScreen ? "flex-end" : "flex-start",
          justifyContent: "space-between",
          gap: 12,
        },

        titleBlock: {
          gap: 4,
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

        title: {
          fontSize: isLargeScreen ? 32 : 28,
          fontWeight: "800",
          letterSpacing: -0.6,
          color: Theme.colors.text,
        },

        dot: {
          color: Theme.colors.primary,
        },

        subtitle: {
          fontSize: 13,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        languageWrap: {
          gap: 6,
          alignItems: isLargeScreen ? "flex-end" : "flex-start",
        },

        languageHeader: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        },

        languageHeaderLabel: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 1,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        languageChips: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          justifyContent: isLargeScreen ? "flex-end" : "flex-start",
        },

        languageChip: {
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
        },

        languageChipText: {
          fontSize: 11,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        workspace: {
          flexDirection: "row",
          gap: 18,
          alignItems: "flex-start",
        },

        livePanel: {
          flex: isLargeScreen ? 1.05 : undefined,
          width: isLargeScreen ? undefined : "100%",
          padding: isLargeScreen ? 18 : 12,
          borderRadius: 24,
          backgroundColor: withOpacity("#EF4444", 0.04),
          borderWidth: 1,
          borderColor: withOpacity("#EF4444", 0.22),
        },

        localPanel: {
          flex: isLargeScreen ? 1.1 : undefined,
          width: isLargeScreen ? undefined : "100%",
          padding: isLargeScreen ? 18 : 12,
          borderRadius: 24,
          backgroundColor: withOpacity(Theme.colors.primary, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.22),
        },

        modeSwitcher: {
          flexDirection: "row",
          gap: 10,
        },

        modeTab: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 12,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        modeTabActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        modeLiveDot: {
          width: 10,
          height: 10,
          borderRadius: 999,
          backgroundColor: "#EF4444",
        },

        modeCopy: {
          gap: 1,
        },

        modeTitle: {
          fontSize: 14,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        modeTitleActive: {
          color: Theme.colors.background,
        },

        modeSub: {
          fontSize: 10,
          color: withOpacity(Theme.colors.text, 0.62),
        },

        modeSubActive: {
          color: withOpacity(Theme.colors.background, 0.8),
        },

        offlineBadge: {
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
        },

        offlineBadgeText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.8,
          color: Theme.colors.primary,
        },

        stationsColumn: {
          width: "100%",
          gap: 12,
        },

        sectionHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        sectionTitleRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
        },

        sectionTitle: {
          fontSize: 11,
          fontWeight: "800",
          letterSpacing: 1.1,
          color: withOpacity(Theme.colors.text, 0.72),
        },

        sectionHint: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.55),
        },

        seeAllBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
        },

        seeAllText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        grid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
        },

        card: {
          width: cardWidth,
          borderRadius: 20,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.2),
        },

        cardActive: {
          borderColor: Theme.colors.primary,
        },

        cardMuted: {
          opacity: 0.55,
        },

        cardGradient: {
          padding: 12,
          gap: 12,
          minHeight: 128,
          justifyContent: "space-between",
        },

        cardTopRow: {
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
        },

        cardArtWrap: {
          position: "relative",
          width: 50,
          height: 50,
          borderRadius: 14,
          overflow: "hidden",
        },

        cardArt: {
          width: "100%",
          height: "100%",
        },

        iconOverlay: {
          position: "absolute",
          bottom: 3,
          right: 3,
          width: 21,
          height: 21,
          borderRadius: 7,
          backgroundColor: withOpacity(Theme.colors.background, 0.85),
          alignItems: "center",
          justifyContent: "center",
        },

        iconOverlayActive: {
          backgroundColor: Theme.colors.primary,
        },

        cardCopy: {
          gap: 6,
        },

        cardTitle: {
          fontSize: 14,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        countPill: {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
        },

        countText: {
          fontSize: 10,
          fontWeight: "700",
          color: withOpacity(Theme.colors.text, 0.8),
        },

        onAirPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 7,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        onAirText: {
          fontSize: 8,
          fontWeight: "800",
          letterSpacing: 0.6,
          color: Theme.colors.background,
        },

        playBadge: {
          width: 30,
          height: 30,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.72),
          alignItems: "center",
          justifyContent: "center",
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen, cardWidth],
  );
};
