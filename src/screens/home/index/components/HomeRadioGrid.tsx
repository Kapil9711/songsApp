import { PRELOADED_RADIO_STATIONS } from "@/data/radio";
import { withOpacity } from "@/screens/auth";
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
  CloudRain,
  Disc3,
  Flame,
  Headphones,
  Heart,
  Languages,
  Play,
  Radio,
  Shuffle,
  TrendingUp,
  Volume2,
  Wifi,
} from "lucide-react-native";
import { memo, useCallback, useMemo } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { HOME_CATEGORIES, HomeCategoryOption } from "./HomeFilterBar";
import { HOME_LARGE_BREAKPOINT } from "./HomeHeroSection";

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

const formatLanguageLabel = (
  selectedLanguages: SongLanguage[],
  mode: LanguageFilterMode,
) => {
  if (!selectedLanguages.length) return "All languages";
  const names = selectedLanguages
    .map((l) => l.charAt(0).toUpperCase() + l.slice(1))
    .join(", ");
  return mode === "include" ? `Only ${names}` : `Excluding ${names}`;
};

const HomeRadioGrid = () => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const cols = width >= 1080 ? 4 : isLargeScreen ? 3 : 2;
  const styles = useStyles(isLargeScreen, cols);

  const activeStationId = useRadioStore((state) => state.activeStationId);
  const setActiveStationId = useRadioStore((state) => state.setActiveStationId);

  const selectedLanguages = useSettingsStore(
    (state) => state.selectedLanguages,
  );
  const languageFilterMode = useSettingsStore(
    (state) => state.languageFilterMode,
  );

  const radioStations = useMemo(
    () => HOME_CATEGORIES.filter((c) => Boolean(c.query)),
    [],
  );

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

  const languageBadgeText = useMemo(
    () => formatLanguageLabel(selectedLanguages, languageFilterMode),
    [selectedLanguages, languageFilterMode],
  );

  const handlePlayStation = useCallback(
    (station: HomeCategoryOption) => {
      const stationSongs = filteredStationsMap[station.id] ?? [];

      if (stationSongs.length === 0) {
        Alert.alert(
          "No Matching Songs",
          `No songs in ${station.title ?? station.label} Radio match your current language filter (${languageBadgeText}). Update your languages in the drawer menu to listen.`,
        );
        return;
      }

      const shuffled = shuffleTracks(stationSongs);
      setActiveStationId(station.id);
      void handleSongPlay(0, shuffled, true);
    },
    [filteredStationsMap, languageBadgeText, setActiveStationId],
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
            Curated offline stations & upcoming live broadcasts
          </Text>
        </View>

        <View style={styles.languagePill}>
          <Languages size={14} color={Theme.colors.primary} />
          <Text numberOfLines={1} style={styles.languagePillText}>
            {languageBadgeText}
          </Text>
        </View>
      </View>

      {/* Live Radio Section (Future-Ready Broadcast Showcase) */}
      <View style={styles.liveSection}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Wifi size={14} color={Theme.colors.primary} />
            <Text style={styles.sectionTitle}>LIVE RADIO</Text>
          </View>
          <View style={styles.comingSoonPill}>
            <Text style={styles.comingSoonText}>COMING SOON</Text>
          </View>
        </View>

        <LinearGradient
          colors={[
            withOpacity(Theme.colors.primary, 0.2),
            withOpacity(Theme.colors.primary, 0.04),
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.liveBanner}
        >
          <View style={styles.liveIconBox}>
            <Radio size={26} color={Theme.colors.primary} />
          </View>

          <View style={styles.liveCopy}>
            <Text style={styles.liveTitle}>Live Broadcast Channels</Text>
            <Text style={styles.liveSub}>
              Tune into 24/7 curated live stations and community DJ rooms—coming
              soon to Riffly.
            </Text>
          </View>
        </LinearGradient>
      </View>

      {/* Local Stations Section */}
      <View style={styles.stationsSection}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Shuffle size={14} color={Theme.colors.primary} />
            <Text style={styles.sectionTitle}>LOCAL STATIONS</Text>
          </View>
          <Text style={styles.sectionHint}>Instant shuffle</Text>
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
                    withOpacity(Theme.colors.primary, 0.03),
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradient}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.iconWrap,
                        isActive && styles.iconWrapActive,
                      ]}
                    >
                      <Icon
                        size={18}
                        color={
                          isActive
                            ? Theme.colors.background
                            : Theme.colors.primary
                        }
                      />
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
                      {station.title ?? station.label}
                    </Text>
                    <Text numberOfLines={1} style={styles.cardSub}>
                      {filteredCount.toLocaleString()}{" "}
                      {filteredCount === 1 ? "song" : "songs"}
                    </Text>
                  </View>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

export const MemoizedHomeRadioGrid = memo(HomeRadioGrid);

const useStyles = (isLargeScreen: boolean, cols: number) => {
  const { Theme } = useTheme();
  const cardWidth = cols === 4 ? "24.1%" : cols === 3 ? "32.3%" : "48.5%";

  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          paddingHorizontal: isLargeScreen ? 28 : 14,
          gap: 20,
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

        languagePill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          maxWidth: isLargeScreen ? 320 : "100%",
        },

        languagePillText: {
          fontSize: 12,
          fontWeight: "600",
          color: Theme.colors.text,
        },

        liveSection: {
          gap: 10,
        },

        stationsSection: {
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

        comingSoonPill: {
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        comingSoonText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.9,
          color: Theme.colors.primary,
        },

        liveBanner: {
          borderRadius: 22,
          padding: isLargeScreen ? 20 : 16,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
        },

        liveIconBox: {
          width: 54,
          height: 54,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
          alignItems: "center",
          justifyContent: "center",
        },

        liveCopy: {
          flex: 1,
          gap: 4,
        },

        liveTitle: {
          fontSize: isLargeScreen ? 18 : 16,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        liveSub: {
          fontSize: 12,
          lineHeight: 18,
          color: withOpacity(Theme.colors.text, 0.68),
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
          borderColor: withOpacity(Theme.colors.primary, 0.22),
        },

        cardActive: {
          borderColor: Theme.colors.primary,
        },

        cardMuted: {
          opacity: 0.55,
        },

        cardGradient: {
          padding: isLargeScreen ? 16 : 14,
          gap: 16,
        },

        cardTop: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        iconWrap: {
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          alignItems: "center",
          justifyContent: "center",
        },

        iconWrapActive: {
          backgroundColor: Theme.colors.primary,
        },

        onAirPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        onAirText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.8,
          color: Theme.colors.background,
        },

        playBadge: {
          width: 30,
          height: 30,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          alignItems: "center",
          justifyContent: "center",
        },

        cardCopy: {
          gap: 3,
        },

        cardTitle: {
          fontSize: 15,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        cardSub: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.68),
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen, cardWidth],
  );
};
