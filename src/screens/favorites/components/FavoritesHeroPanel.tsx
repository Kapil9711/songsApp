import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import { LinearGradient } from "expo-linear-gradient";
import { Heart, Play, Search, Shuffle, X } from "lucide-react-native";
import { memo, useMemo } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export const FAVORITES_LARGE_BREAKPOINT = 768;

interface FavoritesHeroPanelProps {
  totalCount: number;
  coverImages: string[];
  filterQuery: string;
  onChangeFilter: (text: string) => void;
  onPlayAll: () => void;
  onShuffle: () => void;
  isLargeScreen: boolean;
}

const FavoritesHeroPanel = ({
  totalCount,
  coverImages,
  filterQuery,
  onChangeFilter,
  onPlayAll,
  onShuffle,
  isLargeScreen,
}: FavoritesHeroPanelProps) => {
  const { Theme } = useTheme();
  const styles = useStyles(isLargeScreen);
  const hasSongs = totalCount > 0;

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={[
          withOpacity(Theme.colors.primary, 0.2),
          withOpacity(Theme.colors.primary, 0.04),
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.topRow}>
          {/* 2x2 Cover-Art Mosaic */}
          <View style={styles.mosaicWrap}>
            {coverImages.length >= 4 ? (
              <View style={styles.mosaicGrid}>
                {coverImages.slice(0, 4).map((uri, idx) => (
                  <Image
                    key={`${uri}-${idx}`}
                    source={{ uri }}
                    style={styles.mosaicCell}
                    resizeMode="cover"
                  />
                ))}
              </View>
            ) : coverImages[0] ? (
              <Image
                source={{ uri: coverImages[0] }}
                style={styles.singleCover}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.emptyCover}>
                <Heart
                  size={28}
                  color={Theme.colors.primary}
                  fill={withOpacity(Theme.colors.primary, 0.25)}
                />
              </View>
            )}
          </View>

          <View style={styles.titleBlock}>
            <View style={styles.eyebrowPill}>
              <Heart
                size={11}
                color={Theme.colors.primary}
                fill={Theme.colors.primary}
              />
              <Text style={styles.eyebrowText}>RIFFLY FAVORITES</Text>
            </View>

            <Text style={styles.title}>
              Favorites<Text style={styles.dot}>.</Text>
            </Text>

            <Text style={styles.subtitle}>
              {totalCount} {totalCount === 1 ? "saved song" : "saved songs"}
            </Text>
          </View>
        </View>

        <Text style={styles.description}>
          Your personal collection of tracks you never want to lose.
        </Text>

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          <Pressable
            disabled={!hasSongs}
            onPress={onPlayAll}
            style={({ pressed }) => [
              styles.playAllButton,
              !hasSongs && styles.buttonDisabled,
              pressed && hasSongs && styles.pressed,
            ]}
          >
            <Play
              size={15}
              color={Theme.colors.background}
              fill={Theme.colors.background}
            />
            <Text style={styles.playAllText}>Play All</Text>
          </Pressable>

          <Pressable
            disabled={!hasSongs}
            onPress={onShuffle}
            style={({ pressed }) => [
              styles.shuffleButton,
              !hasSongs && styles.buttonDisabled,
              pressed && hasSongs && styles.pressed,
            ]}
          >
            <Shuffle size={15} color={Theme.colors.text} />
            <Text style={styles.shuffleText}>Shuffle</Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* Inline Filter Bar */}
      {hasSongs ? (
        <View style={styles.filterBar}>
          <Search size={16} color={withOpacity(Theme.colors.text, 0.55)} />
          <TextInput
            value={filterQuery}
            onChangeText={onChangeFilter}
            placeholder="Filter your favorites..."
            placeholderTextColor={withOpacity(Theme.colors.text, 0.45)}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.filterInput}
          />
          {filterQuery.length > 0 ? (
            <Pressable onPress={() => onChangeFilter("")} hitSlop={8}>
              <View style={styles.clearWrap}>
                <X size={12} color={Theme.colors.background} />
              </View>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

export const MemoizedFavoritesHeroPanel = memo(FavoritesHeroPanel);

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        wrapper: {
          gap: 12,
          width: isLargeScreen ? 340 : "100%",
        },

        heroCard: {
          borderRadius: 24,
          padding: isLargeScreen ? 22 : 16,
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          gap: 14,
        },

        topRow: {
          flexDirection: isLargeScreen ? "column" : "row",
          alignItems: isLargeScreen ? "flex-start" : "center",
          gap: isLargeScreen ? 16 : 14,
        },

        mosaicWrap: {
          width: isLargeScreen ? 132 : 84,
          height: isLargeScreen ? 132 : 84,
          borderRadius: 18,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
        },

        mosaicGrid: {
          flex: 1,
          flexDirection: "row",
          flexWrap: "wrap",
        },

        mosaicCell: {
          width: "50%",
          height: "50%",
        },

        singleCover: {
          width: "100%",
          height: "100%",
        },

        emptyCover: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
        },

        titleBlock: {
          flex: isLargeScreen ? undefined : 1,
          gap: 4,
        },

        eyebrowPill: {
          flexDirection: "row",
          alignItems: "center",
          alignSelf: "flex-start",
          gap: 6,
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        eyebrowText: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 1.1,
          color: Theme.colors.primary,
        },

        title: {
          fontSize: isLargeScreen ? 30 : 26,
          fontWeight: "800",
          letterSpacing: -0.6,
          color: Theme.colors.text,
        },

        dot: {
          color: Theme.colors.primary,
        },

        subtitle: {
          fontSize: 13,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.72),
        },

        description: {
          fontSize: 13,
          lineHeight: 19,
          color: withOpacity(Theme.colors.text, 0.68),
        },

        actionsRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        },

        playAllButton: {
          flex: 1,
          height: 44,
          borderRadius: 14,
          backgroundColor: Theme.colors.primary,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        },

        playAllText: {
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        shuffleButton: {
          flex: 1,
          height: 44,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        },

        shuffleText: {
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        buttonDisabled: {
          opacity: 0.45,
        },

        filterBar: {
          minHeight: 46,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 14,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        filterInput: {
          flex: 1,
          fontSize: 14,
          color: Theme.colors.text,
          paddingVertical: 8,
        },

        clearWrap: {
          width: 20,
          height: 20,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.5),
          alignItems: "center",
          justifyContent: "center",
        },

        pressed: {
          opacity: 0.85,
        },
      }),
    [Theme, isLargeScreen],
  );
};
