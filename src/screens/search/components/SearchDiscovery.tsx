import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowUpLeft,
  Clock,
  Disc3,
  Flame,
  Headphones,
  Heart,
  Moon,
  Music2,
  Radio,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react-native";
import { memo, useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

export const SEARCH_LARGE_BREAKPOINT = 768;

const TRENDING_SEARCHES = [
  "Blinding Lights",
  "Arijit Singh",
  "Diljit Dosanjh",
  "Chill Vibes",
  "90s Bollywood",
];

const BROWSE_VIBES = [
  {
    label: "Romantic",
    subtitle: "Heartfelt melodies",
    query: "Romance",
    icon: Heart,
  },
  {
    label: "Chill",
    subtitle: "Easy & mellow",
    query: "Chill",
    icon: Headphones,
  },
  {
    label: "Party",
    subtitle: "High energy mixes",
    query: "Party",
    icon: Flame,
  },
  {
    label: "90s Hits",
    subtitle: "Golden nostalgia",
    query: "1990s",
    icon: Disc3,
  },
  {
    label: "Punjabi",
    subtitle: "Top beats & bass",
    query: "Punjabi",
    icon: Radio,
  },
  {
    label: "Late Night",
    subtitle: "Lo-fi & acoustic",
    query: "Acoustic",
    icon: Moon,
  },
];

interface SearchDiscoveryProps {
  recentSearches: string[];
  onSelectSearch: (query: string) => void;
  onRemoveRecent: (query: string) => void;
  onClearRecent: () => void;
}

const SearchDiscovery = ({
  recentSearches,
  onSelectSearch,
  onRemoveRecent,
  onClearRecent,
}: SearchDiscoveryProps) => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= SEARCH_LARGE_BREAKPOINT;
  const styles = useStyles(isLargeScreen);

  return (
    <View style={styles.root}>
      <View style={styles.bentoLayout}>
        {/* Left Column: Recent Chips + Trending Searches */}
        <View style={styles.leftColumn}>
          {recentSearches.length > 0 ? (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Clock size={14} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>RECENT</Text>
                </View>

                <Pressable onPress={onClearRecent} hitSlop={8}>
                  <Text style={styles.clearText}>Clear all</Text>
                </Pressable>
              </View>

              <View style={styles.recentChipsWrap}>
                {recentSearches.map((item) => (
                  <View key={item} style={styles.recentChip}>
                    <Pressable
                      onPress={() => onSelectSearch(item)}
                      style={({ pressed }) => [
                        styles.recentChipTap,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Clock
                        size={12}
                        color={withOpacity(Theme.colors.text, 0.6)}
                      />
                      <Text numberOfLines={1} style={styles.recentChipText}>
                        {item}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => onRemoveRecent(item)}
                      hitSlop={6}
                      accessibilityLabel={`Remove ${item}`}
                      style={styles.recentRemoveBtn}
                    >
                      <X
                        size={12}
                        color={withOpacity(Theme.colors.text, 0.6)}
                      />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <TrendingUp size={14} color={Theme.colors.primary} />
                <Text style={styles.sectionTitle}>TRENDING NOW</Text>
              </View>
            </View>

            <View style={styles.trendingList}>
              {TRENDING_SEARCHES.map((item, index) => (
                <Pressable
                  key={item}
                  onPress={() => onSelectSearch(item)}
                  style={({ pressed }) => [
                    styles.trendingRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <View
                    style={[
                      styles.trendingRank,
                      index === 0 && styles.trendingRankTop,
                    ]}
                  >
                    <Text
                      style={[
                        styles.trendingRankText,
                        index === 0 && styles.trendingRankTextTop,
                      ]}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </Text>
                  </View>

                  <Text numberOfLines={1} style={styles.trendingText}>
                    {item}
                  </Text>

                  <ArrowUpLeft
                    size={15}
                    color={withOpacity(Theme.colors.primary, 0.85)}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Right Column: Curated Vibes Bento Grid */}
        <View style={styles.rightColumn}>
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Sparkles size={14} color={Theme.colors.primary} />
                <Text style={styles.sectionTitle}>EXPLORE BY VIBE</Text>
              </View>
            </View>

            <View style={styles.vibesGrid}>
              {BROWSE_VIBES.map((vibe) => {
                const Icon = vibe.icon;
                return (
                  <Pressable
                    key={vibe.label}
                    onPress={() => onSelectSearch(vibe.query)}
                    style={({ pressed }) => [
                      styles.vibeCard,
                      pressed && styles.pressed,
                    ]}
                  >
                    <LinearGradient
                      colors={[
                        withOpacity(Theme.colors.primary, 0.16),
                        withOpacity(Theme.colors.primary, 0.04),
                      ]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.vibeGradient}
                    >
                      <View style={styles.vibeIconBadge}>
                        <Icon size={17} color={Theme.colors.primary} />
                      </View>
                      <View style={styles.vibeCopy}>
                        <Text numberOfLines={1} style={styles.vibeLabel}>
                          {vibe.label}
                        </Text>
                        <Text numberOfLines={1} style={styles.vibeSubtitle}>
                          {vibe.subtitle}
                        </Text>
                      </View>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.discoveryFooter}>
              <Music2 size={14} color={Theme.colors.primary} />
              <Text style={styles.footerText}>
                Tap any vibe or trend to jump straight into the music.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export const MemoizedSearchDiscovery = memo(SearchDiscovery);

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          paddingHorizontal: isLargeScreen ? 16 : 10,
          paddingTop: 4,
          paddingBottom: 120,
        },

        bentoLayout: {
          flexDirection: isLargeScreen ? "row" : "column",
          gap: 14,
          alignItems: "flex-start",
        },

        leftColumn: {
          flex: isLargeScreen ? 0.95 : undefined,
          width: isLargeScreen ? undefined : "100%",
          gap: 14,
        },

        rightColumn: {
          flex: isLargeScreen ? 1.25 : undefined,
          width: isLargeScreen ? undefined : "100%",
        },

        card: {
          borderRadius: 22,
          padding: isLargeScreen ? 18 : 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.035),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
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

        clearText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        recentChipsWrap: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        recentChip: {
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          paddingLeft: 10,
          paddingRight: 6,
          paddingVertical: 6,
          gap: 6,
          maxWidth: "100%",
        },

        recentChipTap: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          flexShrink: 1,
        },

        recentChipText: {
          fontSize: 13,
          fontWeight: "600",
          color: Theme.colors.text,
          maxWidth: 160,
        },

        recentRemoveBtn: {
          width: 18,
          height: 18,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
          alignItems: "center",
          justifyContent: "center",
        },

        trendingList: {
          gap: 8,
        },

        trendingRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 10,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.06),
        },

        trendingRank: {
          width: 28,
          height: 28,
          borderRadius: 9,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
          alignItems: "center",
          justifyContent: "center",
        },

        trendingRankTop: {
          backgroundColor: Theme.colors.primary,
        },

        trendingRankText: {
          fontSize: 11,
          fontWeight: "800",
          color: withOpacity(Theme.colors.text, 0.75),
        },

        trendingRankTextTop: {
          color: Theme.colors.background,
        },

        trendingText: {
          flex: 1,
          fontSize: 14,
          fontWeight: "600",
          color: Theme.colors.text,
        },

        vibesGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
        },

        vibeCard: {
          width: isLargeScreen ? "31.8%" : "48.4%",
          borderRadius: 18,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.22),
        },

        vibeGradient: {
          padding: 14,
          gap: 12,
        },

        vibeIconBadge: {
          width: 36,
          height: 36,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          alignItems: "center",
          justifyContent: "center",
        },

        vibeCopy: {
          gap: 2,
        },

        vibeLabel: {
          fontSize: 14,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        vibeSubtitle: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        discoveryFooter: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingTop: 4,
        },

        footerText: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.58),
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen],
  );
};
