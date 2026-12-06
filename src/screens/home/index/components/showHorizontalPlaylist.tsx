import { withOpacity } from "@/screens/auth";
import { useGetPlaylistQuery } from "@/shared/api/api.queries";
import { useTheme } from "@/themes/theme.context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { ChevronRight, Disc3, Play } from "lucide-react-native";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { PlaylistSectionVariant } from "./HomeFilterBar";
import { HOME_LARGE_BREAKPOINT } from "./HomeHeroSection";

interface PlaylistItemMeta {
  id: string;
  title: string;
  subtitle: string;
  image?: string;
}

const extractPlaylistMeta = (item: any): PlaylistItemMeta => {
  const image: string | undefined =
    item?.image?.[2]?.url ?? item?.image?.[1]?.url ?? item?.image?.[0]?.url;

  const songCount = item?.songCount ? `${item.songCount} songs` : "";
  const artistNames = Array.isArray(item?.artists?.primary)
    ? item.artists.primary.map((a: any) => a.name).join(", ")
    : "";

  return {
    id: String(item?.id ?? ""),
    title: String(item?.name ?? "Playlist"),
    subtitle: artistNames || songCount || "Curated mix",
    image,
  };
};

const getInitialLimit = (
  variant: PlaylistSectionVariant,
  isLargeScreen: boolean,
) => {
  switch (variant) {
    case "featured":
      return isLargeScreen ? 4 : 3;
    case "grid":
      return isLargeScreen ? 6 : 4;
    case "poster":
      return isLargeScreen ? 4 : 4;
    case "vinyl":
      return isLargeScreen ? 5 : 3;
  }
};

export const ShowHorizontalPlaylist = ({
  query,
  title,
  subTitle,
  variant = "featured",
  defaultExpanded = false,
}: {
  query: string;
  title: string;
  subTitle: string;
  variant?: PlaylistSectionVariant;
  defaultExpanded?: boolean;
}) => {
  const { Theme } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const styles = useStyles(isLargeScreen);
  const { data } = useGetPlaylistQuery(query);
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  const allItems: any[] = data?.all ?? [];
  const initialLimit = getInitialLimit(variant, isLargeScreen);
  const canExpand = allItems.length > initialLimit;
  const visibleItems = expanded ? allItems : allItems.slice(0, initialLimit);

  const handleOpenPlaylist = useCallback(
    (id?: string) => {
      if (!id) return;
      router.push({
        pathname: "/(drawer)/(tabs)/home/dynamicSong",
        params: {
          id,
          isAlbum: 0,
        },
      });
    },
    [router],
  );

  if (!allItems.length) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <View style={styles.accentDot} />
            <Text style={styles.title}>{title}</Text>
          </View>
          <Text style={styles.subtitle}>{subTitle}</Text>
        </View>

        {canExpand ? (
          <Pressable
            onPress={() => setExpanded((prev) => !prev)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.expandButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.expandText}>
              {expanded ? "Show less" : `View all (${allItems.length})`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {variant === "featured" ? (
        <View style={styles.featuredGrid}>
          {visibleItems.map((item, index) => {
            const meta = extractPlaylistMeta(item);
            return (
              <Pressable
                key={meta.id || `feat-${index}`}
                onPress={() => handleOpenPlaylist(meta.id)}
                style={({ pressed }) => [
                  styles.featuredCard,
                  pressed && styles.pressed,
                ]}
              >
                <LinearGradient
                  colors={[
                    withOpacity(Theme.colors.primary, 0.16),
                    withOpacity(Theme.colors.text, 0.03),
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.featuredGradient}
                >
                  {meta.image ? (
                    <Image
                      source={{ uri: meta.image }}
                      style={styles.featuredImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.featuredImagePlaceholder} />
                  )}

                  <View style={styles.featuredInfo}>
                    <View style={styles.featuredPill}>
                      <Text style={styles.featuredPillText}>MIX</Text>
                    </View>
                    <Text numberOfLines={2} style={styles.featuredTitle}>
                      {meta.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.featuredSub}>
                      {meta.subtitle}
                    </Text>
                  </View>

                  <View style={styles.playCircle}>
                    <Play
                      size={14}
                      color={Theme.colors.background}
                      fill={Theme.colors.background}
                    />
                  </View>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {variant === "grid" ? (
        <View style={styles.bentoGrid}>
          {visibleItems.map((item, index) => {
            const meta = extractPlaylistMeta(item);
            return (
              <Pressable
                key={meta.id || `grid-${index}`}
                onPress={() => handleOpenPlaylist(meta.id)}
                style={({ pressed }) => [
                  styles.gridTile,
                  pressed && styles.pressed,
                ]}
              >
                {meta.image ? (
                  <Image
                    source={{ uri: meta.image }}
                    style={styles.gridImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.gridImagePlaceholder} />
                )}
                <View style={styles.gridMeta}>
                  <Text numberOfLines={1} style={styles.gridTitle}>
                    {meta.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.gridSub}>
                    {meta.subtitle}
                  </Text>
                </View>
                <ChevronRight
                  size={16}
                  color={withOpacity(Theme.colors.text, 0.45)}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {variant === "poster" ? (
        <View style={styles.posterGrid}>
          {visibleItems.map((item, index) => {
            const meta = extractPlaylistMeta(item);
            return (
              <Pressable
                key={meta.id || `poster-${index}`}
                onPress={() => handleOpenPlaylist(meta.id)}
                style={({ pressed }) => [
                  styles.posterCard,
                  pressed && styles.pressed,
                ]}
              >
                {meta.image ? (
                  <Image
                    source={{ uri: meta.image }}
                    style={styles.posterImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.posterPlaceholder} />
                )}

                <LinearGradient
                  colors={["transparent", "rgba(0,0,0,0.84)"]}
                  style={styles.posterOverlay}
                >
                  <Text numberOfLines={2} style={styles.posterTitle}>
                    {meta.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.posterSub}>
                    {meta.subtitle}
                  </Text>
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {variant === "vinyl" ? (
        <View style={styles.vinylGrid}>
          {visibleItems.map((item, index) => {
            const meta = extractPlaylistMeta(item);
            return (
              <Pressable
                key={meta.id || `vinyl-${index}`}
                onPress={() => handleOpenPlaylist(meta.id)}
                style={({ pressed }) => [
                  styles.vinylCard,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.vinylRing}>
                  {meta.image ? (
                    <Image
                      source={{ uri: meta.image }}
                      style={styles.vinylImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.vinylPlaceholder}>
                      <Disc3 size={28} color={Theme.colors.primary} />
                    </View>
                  )}
                </View>
                <Text numberOfLines={1} style={styles.vinylTitle}>
                  {meta.title}
                </Text>
                <Text numberOfLines={1} style={styles.vinylSub}>
                  {meta.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        section: {
          gap: 12,
        },

        headerRow: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 12,
        },

        headerText: {
          gap: 3,
          flex: 1,
        },

        titleRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },

        accentDot: {
          width: 7,
          height: 7,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        title: {
          fontSize: isLargeScreen ? 22 : 20,
          fontWeight: "800",
          letterSpacing: -0.4,
          color: Theme.colors.text,
        },

        subtitle: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.62),
        },

        expandButton: {
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
        },

        expandText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        // Featured Editorial Grid (1-col mobile, 2-col large)
        featuredGrid: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
        },

        featuredCard: {
          width: isLargeScreen ? "49.2%" : "100%",
          borderRadius: 20,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.22),
        },

        featuredGradient: {
          flexDirection: "row",
          alignItems: "center",
          padding: 12,
          gap: 12,
        },

        featuredImage: {
          width: 74,
          height: 74,
          borderRadius: 14,
        },

        featuredImagePlaceholder: {
          width: 74,
          height: 74,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        featuredInfo: {
          flex: 1,
          gap: 4,
        },

        featuredPill: {
          alignSelf: "flex-start",
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
        },

        featuredPillText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 1,
          color: Theme.colors.primary,
        },

        featuredTitle: {
          fontSize: 15,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        featuredSub: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        playCircle: {
          width: 34,
          height: 34,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        // Bento Grid Cards (2-col mobile, 3-col large)
        bentoGrid: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 10,
        },

        gridTile: {
          width: isLargeScreen ? "32.4%" : "48.4%",
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 10,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
        },

        gridImage: {
          width: 50,
          height: 50,
          borderRadius: 12,
        },

        gridImagePlaceholder: {
          width: 50,
          height: 50,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        gridMeta: {
          flex: 1,
          gap: 2,
        },

        gridTitle: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        gridSub: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.6),
        },

        // Poster Grid (2-col mobile, 4-col large)
        posterGrid: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
        },

        posterCard: {
          width: isLargeScreen ? "23.8%" : "48.2%",
          aspectRatio: 0.82,
          borderRadius: 20,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
        },

        posterImage: {
          width: "100%",
          height: "100%",
        },

        posterPlaceholder: {
          width: "100%",
          height: "100%",
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        posterOverlay: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 12,
          paddingTop: 32,
          paddingBottom: 12,
          gap: 2,
        },

        posterTitle: {
          fontSize: 14,
          fontWeight: "800",
          color: "#FFFFFF",
        },

        posterSub: {
          fontSize: 11,
          color: "rgba(255,255,255,0.75)",
        },

        // Vinyl Grid (3-col mobile, 5-col large)
        vinylGrid: {
          paddingHorizontal: isLargeScreen ? 28 : 16,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12,
        },

        vinylCard: {
          width: isLargeScreen ? "18.8%" : "30.8%",
          alignItems: "center",
          gap: 6,
        },

        vinylRing: {
          width: "100%",
          aspectRatio: 1,
          borderRadius: 999,
          padding: 4,
          borderWidth: 1.5,
          borderColor: withOpacity(Theme.colors.primary, 0.35),
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          alignItems: "center",
          justifyContent: "center",
        },

        vinylImage: {
          width: "100%",
          height: "100%",
          borderRadius: 999,
        },

        vinylPlaceholder: {
          width: "100%",
          height: "100%",
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
          alignItems: "center",
          justifyContent: "center",
        },

        vinylTitle: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.text,
          textAlign: "center",
        },

        vinylSub: {
          fontSize: 11,
          color: withOpacity(Theme.colors.text, 0.6),
          textAlign: "center",
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen],
  );
};

export const MemoizedShowHorizontalPlaylist = memo(ShowHorizontalPlaylist);
