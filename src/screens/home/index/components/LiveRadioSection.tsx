import { heritageFmCover, liveFmCover } from "@/assets";
import { PlayerService } from "@/components/player/player.service";
import { withOpacity } from "@/screens/auth";
import { usePlayerStore } from "@/store/player.store";
import { useRadioStore } from "@/store/radio.store";
import { useTheme } from "@/themes/theme.context";
import type { MediaItem } from "@rntp/player";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import {
  MapPin,
  Play,
  Radio,
  Search,
  Sparkles,
  Volume2,
  Wifi,
  X,
} from "lucide-react-native";
import { memo, useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { HOME_LARGE_BREAKPOINT } from "./HomeHeroSection";

const AKASHVANI_STATIONS_URL =
  "https://raw.githubusercontent.com/codito/akashvani/master/stations.json";

export interface LiveStation {
  name: string;
  stream_url: string;
  state?: string;
  language?: string;
  epg_id?: string;
}

type RegionFilter = "all" | "up" | "uk";

const VIVIDH_BHARATI_FALLBACK: LiveStation = {
  name: "Vividh Bharati",
  stream_url:
    "https://radio.wavespb.com/live/146ed6ec6dea5a24/146ed6ec6dea5a24.m3u8",
  state: "NATIONAL",
  language: "Hindi",
  epg_id: "1",
};

// Vividh Bharati (National), Kanpur, Lucknow, Najibabad, and Gorakhpur pinned on top.
const PRIORITY_NAMES = [
  "vividh bharati",
  "fm rainbow kanpur",
  "fm rainbow lucknow",
  "akashvani najibabad",
  "akashvani gorakhpur",
  "akashvani kanpur",
  "akashvani lucknow",
  "akashvani dehradun",
];

const QUICK_TUNE_CITIES = [
  { label: "Kanpur", match: "fm rainbow kanpur" },
  { label: "Lucknow", match: "fm rainbow lucknow" },
  { label: "Najibabad", match: "najibabad" },
  { label: "Gorakhpur", match: "gorakhpur" },
];

const extractDistrictLabel = (station: LiveStation): string => {
  const upperState = station.state?.toUpperCase() ?? "";
  if (upperState === "NATIONAL") {
    return "National · Hindi";
  }
  const cleaned = station.name
    .replace(/^(FM Rainbow|Akashvani)\s+/i, "")
    .trim();
  const stateLabel = upperState === "UTTARAKHAND" ? "Uttarakhand" : "UP";
  return `${cleaned} · ${stateLabel}`;
};

const fetchLiveHindiStations = async (): Promise<LiveStation[]> => {
  const response = await fetch(AKASHVANI_STATIONS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch live stations (${response.status})`);
  }
  const data: unknown = await response.json();
  const list: any[] = Array.isArray(data)
    ? data
    : Array.isArray((data as any)?.stations)
      ? (data as any).stations
      : Object.values((data as Record<string, any>) ?? {});

  const filtered = list.filter((item): item is LiveStation => {
    if (!item?.name || !item?.stream_url?.startsWith("https://")) return false;
    const state = String(item.state ?? "").toUpperCase();
    const lang = String(item.language ?? "").toLowerCase();
    const isVividhBharatiNational =
      state === "NATIONAL" &&
      item.name.toLowerCase().includes("vividh bharati");
    const isTargetState =
      state === "UTTAR PRADESH" || state === "UTTARAKHAND";
    const isHindi = lang.includes("hindi");
    return (isTargetState && isHindi) || isVividhBharatiNational;
  });

  return [...filtered].sort((a, b) => {
    const aName = a.name.toLowerCase();
    const bName = b.name.toLowerCase();
    const aIdx = PRIORITY_NAMES.findIndex((k) => aName.includes(k));
    const bIdx = PRIORITY_NAMES.findIndex((k) => bName.includes(k));
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
};

const LiveRadioSection = () => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const cols = width >= 1080 ? 3 : 2;
  const styles = useStyles(isLargeScreen, cols);

  const [region, setRegion] = useState<RegionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);
  const setActiveStationId = useRadioStore((state) => state.setActiveStationId);

  const {
    data: stations = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["live-radio", "akashvani-hindi-v2"],
    queryFn: fetchLiveHindiStations,
    staleTime: 1000 * 60 * 30,
  });

  const allLiveStations = useMemo(() => {
    const hasVividh = stations.some(
      (s) =>
        s.state?.toUpperCase() === "NATIONAL" &&
        s.name.toLowerCase().includes("vividh bharati"),
    );
    return hasVividh ? stations : [VIVIDH_BHARATI_FALLBACK, ...stations];
  }, [stations]);

  const vividhBharatiStation = useMemo(
    () =>
      allLiveStations.find(
        (s) =>
          s.state?.toUpperCase() === "NATIONAL" &&
          s.name.toLowerCase().includes("vividh bharati"),
      ) ?? VIVIDH_BHARATI_FALLBACK,
    [allLiveStations],
  );

  const upCount = useMemo(
    () =>
      allLiveStations.filter(
        (s) => s.state?.toUpperCase() === "UTTAR PRADESH",
      ).length,
    [allLiveStations],
  );
  const ukCount = useMemo(
    () =>
      allLiveStations.filter(
        (s) => s.state?.toUpperCase() === "UTTARAKHAND",
      ).length,
    [allLiveStations],
  );

  const filteredStations = useMemo(() => {
    const byRegion = allLiveStations.filter((s) => {
      const state = s.state?.toUpperCase() ?? "";
      if (region === "up") return state === "UTTAR PRADESH";
      if (region === "uk") return state === "UTTARAKHAND";
      return true;
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byRegion;

    return byRegion.filter((s) => {
      const haystack = `${s.name} ${s.state ?? ""} ${s.language ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [allLiveStations, region, searchQuery]);

  const initialLimit = cols === 3 ? 6 : 4;
  const visibleStations =
    searchQuery.trim() || expanded || region !== "all"
      ? filteredStations
      : filteredStations.slice(0, initialLimit);

  const handlePlayLive = useCallback(
    async (station: LiveStation) => {
      try {
        const mediaId = `live-${station.epg_id || station.name}`;
        const liveItem: MediaItem = {
          mediaId,
          url: station.stream_url,
          title: station.name,
          artist: extractDistrictLabel(station),
          isLive: true,
          mimeType: "application/x-mpegURL",
        };

        setActiveStationId(null);
        await PlayerService.playQueue([liveItem], 0);
      } catch (err) {
        console.error("[LiveRadioSection] Playback failed:", err);
        Alert.alert(
          "Live Radio",
          `Unable to play ${station.name} right now. Please try another station.`,
        );
      }
    },
    [setActiveStationId],
  );

  const isVividhPlaying =
    activeMediaId ===
    `live-${vividhBharatiStation.epg_id || vividhBharatiStation.name}`;

  const regionOptions: { id: RegionFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: allLiveStations.length },
    { id: "up", label: "Uttar Pradesh", count: upCount },
    { id: "uk", label: "Uttarakhand", count: ukCount },
  ];

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View style={styles.liveHeaderDot} />
          <Text style={styles.sectionTitle}>LIVE BROADCASTS · REAL-TIME FM</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{allLiveStations.length}</Text>
          </View>
        </View>

        {!searchQuery.trim() &&
        region === "all" &&
        filteredStations.length > initialLimit ? (
          <Pressable
            onPress={() => setExpanded((prev) => !prev)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.expandBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.expandText}>
              {expanded ? "Show less" : `View all (${filteredStations.length})`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Dedicated Featured Card: Vividh Bharati (National Hindi) */}
      <LinearGradient
        colors={[
          withOpacity(Theme.colors.primary, 0.28),
          withOpacity(Theme.colors.primary, 0.06),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.featuredCard}
      >
        <View style={styles.featuredTop}>
          <View style={styles.featuredArtWrap}>
            <Image
              source={heritageFmCover}
              style={styles.featuredArt}
              resizeMode="cover"
            />
            <View style={styles.featuredArtBadge}>
              <Sparkles size={11} color={Theme.colors.background} />
            </View>
          </View>

          <View style={styles.featuredCopy}>
            <View style={styles.featuredPill}>
              <View style={styles.liveDot} />
              <Text style={styles.featuredPillText}>
                {isVividhPlaying ? "ON AIR · NATIONAL" : "FEATURED NATIONAL FM"}
              </Text>
            </View>

            <Text numberOfLines={1} style={styles.featuredTitle}>
              {vividhBharatiStation.name}
            </Text>
            <Text numberOfLines={1} style={styles.featuredSub}>
              All India Radio · Classic & Evergreen Hindi
            </Text>

            <Pressable
              onPress={() => void handlePlayLive(vividhBharatiStation)}
              style={({ pressed }) => [
                styles.tuneInBtn,
                pressed && styles.pressed,
              ]}
            >
              {isVividhPlaying ? (
                <Volume2 size={14} color={Theme.colors.background} />
              ) : (
                <Play
                  size={14}
                  color={Theme.colors.background}
                  fill={Theme.colors.background}
                />
              )}
              <Text style={styles.tuneInText}>
                {isVividhPlaying ? "Playing Live" : "Tune In Live"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Quick-Tune Cities: Kanpur, Najibabad, Gorakhpur */}
        <View style={styles.quickTuneRow}>
          {QUICK_TUNE_CITIES.map((city) => {
            const target = allLiveStations.find((s) =>
              s.name.toLowerCase().includes(city.match),
            );
            if (!target) return null;
            const isCityPlaying =
              activeMediaId === `live-${target.epg_id || target.name}`;

            return (
              <Pressable
                key={city.label}
                onPress={() => void handlePlayLive(target)}
                style={({ pressed }) => [
                  styles.quickCityPill,
                  isCityPlaying && styles.quickCityPillActive,
                  pressed && styles.pressed,
                ]}
              >
                <Radio
                  size={12}
                  color={
                    isCityPlaying
                      ? Theme.colors.background
                      : Theme.colors.primary
                  }
                />
                <Text
                  style={[
                    styles.quickCityText,
                    isCityPlaying && styles.quickCityTextActive,
                  ]}
                >
                  {city.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </LinearGradient>

      {/* State Filter Pills */}
      <View style={styles.regionRow}>
        {regionOptions.map((opt) => {
          const active = region === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => setRegion(opt.id)}
              style={({ pressed }) => [
                styles.regionPill,
                active && styles.regionPillActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.regionText,
                  active && styles.regionTextActive,
                ]}
              >
                {opt.label} ({opt.count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search District / Channel */}
      <View style={styles.searchBar}>
        <Search size={15} color={withOpacity(Theme.colors.text, 0.55)} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search district (Kanpur, Najibabad, Gorakhpur)..."
          placeholderTextColor={withOpacity(Theme.colors.text, 0.45)}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {searchQuery.length > 0 ? (
          <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
            <View style={styles.clearWrap}>
              <X size={12} color={Theme.colors.background} />
            </View>
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator size="small" color={Theme.colors.primary} />
          <Text style={styles.stateText}>Loading UP & UK Hindi FM...</Text>
        </View>
      ) : isError ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateText}>Couldn't load live FM stations.</Text>
          <Pressable
            onPress={() => void refetch()}
            style={({ pressed }) => [
              styles.retryBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : visibleStations.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateText}>
            No stations match "{searchQuery.trim()}".
          </Text>
        </View>
      ) : (
        /* Stylish Multi-Column Live FM Cards */
        <View style={styles.grid}>
          {visibleStations.map((station, idx) => {
            const mediaId = `live-${station.epg_id || station.name}`;
            const isPlaying = activeMediaId === mediaId;
            const useHeritageArt =
              station.name.toLowerCase().includes("vividh bharati") ||
              station.name.toLowerCase().includes("kanpur") ||
              station.name.toLowerCase().includes("lucknow") ||
              station.name.toLowerCase().includes("najibabad") ||
              station.name.toLowerCase().includes("gorakhpur");

            return (
              <Pressable
                key={`${mediaId}-${idx}`}
                onPress={() => void handlePlayLive(station)}
                style={({ pressed }) => [
                  styles.stationCard,
                  isPlaying && styles.stationCardActive,
                  pressed && styles.pressed,
                ]}
              >
                <LinearGradient
                  colors={[
                    withOpacity(Theme.colors.primary, isPlaying ? 0.24 : 0.12),
                    withOpacity(Theme.colors.text, 0.03),
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.stationGradient}
                >
                  <View style={styles.stationTopRow}>
                    <Image
                      source={useHeritageArt ? heritageFmCover : liveFmCover}
                      style={styles.stationThumb}
                      resizeMode="cover"
                    />

                    {isPlaying ? (
                      <View style={styles.liveBadge}>
                        <Volume2 size={11} color={Theme.colors.background} />
                        <Text style={styles.liveBadgeText}>LIVE</Text>
                      </View>
                    ) : (
                      <View style={styles.playCircle}>
                        <Play
                          size={13}
                          color={Theme.colors.primary}
                          fill={Theme.colors.primary}
                        />
                      </View>
                    )}
                  </View>

                  <View style={styles.stationCopy}>
                    <Text numberOfLines={2} style={styles.stationName}>
                      {station.name}
                    </Text>

                    <View style={styles.districtPill}>
                      <MapPin
                        size={10}
                        color={Theme.colors.primary}
                      />
                      <Text numberOfLines={1} style={styles.districtText}>
                        {extractDistrictLabel(station)}
                      </Text>
                    </View>
                  </View>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
};

export const MemoizedLiveRadioSection = memo(LiveRadioSection);

const useStyles = (isLargeScreen: boolean, cols: number) => {
  const { Theme } = useTheme();
  const cardWidth = cols === 3 ? "32.3%" : "48.6%";

  return useMemo(
    () =>
      StyleSheet.create({
        section: {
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

        liveHeaderDot: {
          width: 8,
          height: 8,
          borderRadius: 999,
          backgroundColor: "#EF4444",
        },

        sectionTitle: {
          fontSize: 11,
          fontWeight: "800",
          letterSpacing: 1.1,
          color: withOpacity(Theme.colors.text, 0.72),
        },

        countBadge: {
          paddingHorizontal: 7,
          paddingVertical: 1,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
        },

        countBadgeText: {
          fontSize: 10,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        expandBtn: {
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
        },

        expandText: {
          fontSize: 11,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        // Featured Vividh Bharati Card
        featuredCard: {
          borderRadius: 22,
          padding: isLargeScreen ? 18 : 14,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.3),
          gap: 12,
        },

        featuredTop: {
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
        },

        featuredArtWrap: {
          position: "relative",
          width: isLargeScreen ? 94 : 82,
          height: isLargeScreen ? 94 : 82,
          borderRadius: 18,
          overflow: "hidden",
        },

        featuredArt: {
          width: "100%",
          height: "100%",
        },

        featuredArtBadge: {
          position: "absolute",
          top: 6,
          left: 6,
          width: 22,
          height: 22,
          borderRadius: 7,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        featuredCopy: {
          flex: 1,
          gap: 5,
          alignItems: "flex-start",
        },

        featuredPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.68),
        },

        liveDot: {
          width: 6,
          height: 6,
          borderRadius: 999,
          backgroundColor: "#EF4444",
        },

        featuredPillText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.9,
          color: Theme.colors.primary,
        },

        featuredTitle: {
          fontSize: 18,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        featuredSub: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.72),
        },

        tuneInBtn: {
          marginTop: 2,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        tuneInText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        quickTuneRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        quickCityPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 11,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        quickCityPillActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        quickCityText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        quickCityTextActive: {
          color: Theme.colors.background,
        },

        regionRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        regionPill: {
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        regionPillActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        regionText: {
          fontSize: 12,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.78),
        },

        regionTextActive: {
          color: Theme.colors.background,
          fontWeight: "700",
        },

        searchBar: {
          minHeight: 42,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 12,
          borderRadius: 13,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        searchInput: {
          flex: 1,
          fontSize: 13,
          color: Theme.colors.text,
          paddingVertical: 7,
        },

        clearWrap: {
          width: 18,
          height: 18,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.5),
          alignItems: "center",
          justifyContent: "center",
        },

        stateBox: {
          paddingVertical: 20,
          paddingHorizontal: 16,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        },

        stateText: {
          fontSize: 13,
          color: withOpacity(Theme.colors.text, 0.7),
        },

        retryBtn: {
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        retryText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        // Stylish Multi-Column Station Cards
        grid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
        },

        stationCard: {
          width: cardWidth,
          borderRadius: 20,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.2),
        },

        stationCardActive: {
          borderColor: Theme.colors.primary,
        },

        stationGradient: {
          padding: 12,
          gap: 12,
          minHeight: 134,
          justifyContent: "space-between",
        },

        stationTopRow: {
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
        },

        stationThumb: {
          width: 50,
          height: 50,
          borderRadius: 14,
        },

        stationCopy: {
          gap: 6,
        },

        stationName: {
          fontSize: 14,
          fontWeight: "800",
          color: Theme.colors.text,
          lineHeight: 18,
        },

        districtPill: {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
        },

        districtText: {
          fontSize: 10,
          fontWeight: "700",
          color: withOpacity(Theme.colors.text, 0.8),
        },

        liveBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: "#EF4444",
        },

        liveBadgeText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.8,
          color: "#FFFFFF",
        },

        playCircle: {
          width: 32,
          height: 32,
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
