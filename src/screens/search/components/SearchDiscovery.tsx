import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import {
  ArrowUpLeft,
  Clock,
  Disc3,
  Flame,
  Headphones,
  Heart,
  Music2,
  Radio,
  Sparkles,
  TrendingUp,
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
  { label: "Romantic", query: "Romance", icon: Heart },
  { label: "Chill", query: "Chill", icon: Headphones },
  { label: "Party", query: "Party", icon: Flame },
  { label: "90s Hits", query: "1990s", icon: Disc3 },
  { label: "Punjabi", query: "Punjabi", icon: Radio },
  { label: "Acoustic", query: "Acoustic", icon: Music2 },
];

interface SearchDiscoveryProps {
  recentSearches: string[];
  onSelectSearch: (query: string) => void;
  onClearRecent: () => void;
}

const SearchDiscovery = ({
  recentSearches,
  onSelectSearch,
  onClearRecent,
}: SearchDiscoveryProps) => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= SEARCH_LARGE_BREAKPOINT;
  const styles = useStyles(isLargeScreen);

  return (
    <View style={styles.root}>
      <View style={styles.bentoLayout}>
        {/* Left Column: Recent Searches + Browse Vibes */}
        <View style={styles.leftColumn}>
          {recentSearches.length > 0 ? (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleRow}>
                  <Clock size={14} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>RECENT SEARCHES</Text>
                </View>

                <Pressable onPress={onClearRecent} hitSlop={8}>
                  <Text style={styles.clearText}>Clear all</Text>
                </Pressable>
              </View>

              <View style={styles.recentList}>
                {recentSearches.map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => onSelectSearch(item)}
                    style={({ pressed }) => [
                      styles.recentRow,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.recentIconWrap}>
                      <Clock
                        size={14}
                        color={withOpacity(Theme.colors.text, 0.7)}
                      />
                    </View>
                    <Text numberOfLines={1} style={styles.recentText}>
                      {item}
                    </Text>
                    <ArrowUpLeft
                      size={16}
                      color={withOpacity(Theme.colors.text, 0.45)}
                    />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Sparkles size={14} color={Theme.colors.primary} />
                <Text style={styles.sectionTitle}>BROWSE VIBES</Text>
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
                      styles.vibeTile,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.vibeIconBadge}>
                      <Icon size={16} color={Theme.colors.primary} />
                    </View>
                    <Text numberOfLines={1} style={styles.vibeLabel}>
                      {vibe.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Right Column: Trending Searches */}
        <View style={styles.rightColumn}>
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <TrendingUp size={14} color={Theme.colors.primary} />
                <Text style={styles.sectionTitle}>TRENDING SEARCHES</Text>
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

            <View style={styles.discoveryFooter}>
              <Music2 size={14} color={Theme.colors.primary} />
              <Text style={styles.footerText}>
                Tap any vibe or trend to explore instantly.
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
          paddingTop: 8,
          paddingBottom: 120,
        },

        bentoLayout: {
          flexDirection: isLargeScreen ? "row" : "column",
          gap: 16,
          alignItems: "flex-start",
        },

        leftColumn: {
          flex: isLargeScreen ? 1.2 : undefined,
          width: isLargeScreen ? undefined : "100%",
          gap: 16,
        },

        rightColumn: {
          flex: isLargeScreen ? 0.9 : undefined,
          width: isLargeScreen ? undefined : "100%",
        },

        card: {
          borderRadius: 22,
          padding: isLargeScreen ? 20 : 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.035),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
          gap: 14,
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

        recentList: {
          gap: 8,
        },

        recentRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 10,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.06),
        },

        recentIconWrap: {
          width: 30,
          height: 30,
          borderRadius: 10,
          backgroundColor: withOpacity(Theme.colors.text, 0.06),
          alignItems: "center",
          justifyContent: "center",
        },

        recentText: {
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

        vibeTile: {
          width: isLargeScreen ? "31.6%" : "48.2%",
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 12,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.primary, 0.08),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.2),
        },

        vibeIconBadge: {
          width: 32,
          height: 32,
          borderRadius: 10,
          backgroundColor: withOpacity(Theme.colors.background, 0.7),
          alignItems: "center",
          justifyContent: "center",
        },

        vibeLabel: {
          flex: 1,
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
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
