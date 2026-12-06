import { SongSmallCard } from "@/components/songs/songSmalCard";
import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import { LinearGradient } from "expo-linear-gradient";
import {
  ChevronRight,
  Disc3,
  ListMusic,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react-native";
import { memo, useMemo } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SEARCH_LARGE_BREAKPOINT } from "./SearchDiscovery";

export type SearchFocusSection = "overview" | "songs" | "albums" | "playlists";

export type SearchItem = {
  id?: string | number;
  _id?: string;
  name?: string;
  title?: string;
  image?: { url?: string }[];
  imageUrl?: string;
  artwork?: string;
  [key: string]: any;
};

export const getSearchItemName = (item: SearchItem) =>
  item.name ?? item.title ?? "Untitled";

export const getSearchItemImage = (item: SearchItem) =>
  item.image?.[2]?.url ??
  item.image?.[1]?.url ??
  item.image?.[0]?.url ??
  item.imageUrl ??
  item.artwork ??
  undefined;

const getArtistLine = (item: SearchItem) =>
  Array.isArray(item?.artists?.primary)
    ? item.artists.primary.map((a: any) => a.name).join(", ")
    : "";

interface SearchOverviewResultsProps {
  songs: SearchItem[];
  albums: SearchItem[];
  playlists: SearchItem[];
  activeMediaId?: string | number;
  onPlaySong: (index: number, list: SearchItem[]) => void;
  onOpenCollection: (item: SearchItem, kind: "album" | "playlist") => void;
  onFocusSection: (section: Exclude<SearchFocusSection, "overview">) => void;
}

const SearchOverviewResults = ({
  songs,
  albums,
  playlists,
  activeMediaId,
  onPlaySong,
  onOpenCollection,
  onFocusSection,
}: SearchOverviewResultsProps) => {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= SEARCH_LARGE_BREAKPOINT;
  const collectionCols = width >= 1080 ? 4 : isLargeScreen ? 3 : 2;
  const styles = useStyles(isLargeScreen, collectionCols);

  // Choose best top result: first song, else first album, else first playlist
  const topResult = useMemo(() => {
    if (songs.length > 0) {
      return { kind: "song" as const, item: songs[0] };
    }
    if (albums.length > 0) {
      return { kind: "album" as const, item: albums[0] };
    }
    if (playlists.length > 0) {
      return { kind: "playlist" as const, item: playlists[0] };
    }
    return null;
  }, [songs, albums, playlists]);

  const topSongs = useMemo(
    () => songs.slice(0, isLargeScreen ? 4 : 4),
    [songs, isLargeScreen],
  );

  const visibleAlbums = useMemo(
    () => albums.slice(0, collectionCols * 2),
    [albums, collectionCols],
  );

  const visiblePlaylists = useMemo(
    () => playlists.slice(0, collectionCols * 2),
    [playlists, collectionCols],
  );

  const renderCollectionTile = (
    item: SearchItem,
    kind: "album" | "playlist",
    idx: number,
  ) => {
    const name = getSearchItemName(item);
    const image = getSearchItemImage(item);
    const isAlbum = kind === "album";

    return (
      <Pressable
        key={`${kind}-${String(item.id ?? item._id ?? idx)}`}
        onPress={() => onOpenCollection(item, kind)}
        style={({ pressed }) => [
          styles.collectionCard,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.collectionArtwork}>
          {image ? (
            <Image
              source={{ uri: image }}
              style={styles.collectionImage}
              resizeMode="cover"
            />
          ) : isAlbum ? (
            <Disc3 size={20} color={Theme.colors.primary} />
          ) : (
            <ListMusic size={20} color={Theme.colors.primary} />
          )}
        </View>

        <View style={styles.collectionInfo}>
          <Text numberOfLines={1} style={styles.collectionTitle}>
            {name}
          </Text>
          <View style={styles.collectionBadge}>
            <Text style={styles.collectionBadgeText}>
              {isAlbum ? "ALBUM" : "PLAYLIST"}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      {/* Top Row Bento: Top Result Spotlight + Top Songs */}
      {topResult ? (
        <View style={styles.topBento}>
          <View style={styles.topResultCol}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Sparkles size={13} color={Theme.colors.primary} />
                <Text style={styles.sectionTitle}>TOP RESULT</Text>
              </View>
            </View>

            {(() => {
              const item = topResult.item;
              const name = getSearchItemName(item);
              const image = getSearchItemImage(item);
              const artist = getArtistLine(item);
              const isSong = topResult.kind === "song";
              const isPlaying = isSong && activeMediaId === item.id;

              return (
                <Pressable
                  onPress={() => {
                    if (isSong) {
                      onPlaySong(0, songs);
                    } else {
                      onOpenCollection(item, topResult.kind);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.spotlightWrap,
                    pressed && styles.pressed,
                  ]}
                >
                  <LinearGradient
                    colors={[
                      withOpacity(Theme.colors.primary, 0.22),
                      withOpacity(Theme.colors.primary, 0.05),
                    ]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.spotlightCard}
                  >
                    <View style={styles.spotlightArtWrap}>
                      {image ? (
                        <Image
                          source={{ uri: image }}
                          style={styles.spotlightArt}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.spotlightArtPlaceholder}>
                          <Disc3 size={30} color={Theme.colors.primary} />
                        </View>
                      )}
                    </View>

                    <View style={styles.spotlightCopy}>
                      <View style={styles.spotlightTypePill}>
                        <Text style={styles.spotlightTypeText}>
                          {topResult.kind.toUpperCase()}
                        </Text>
                      </View>
                      <Text numberOfLines={2} style={styles.spotlightTitle}>
                        {name}
                      </Text>
                      <Text numberOfLines={1} style={styles.spotlightSub}>
                        {artist ||
                          (isSong
                            ? "Track"
                            : topResult.kind === "album"
                              ? "Album"
                              : "Playlist")}
                      </Text>
                    </View>

                    <View style={styles.spotlightPlayCircle}>
                      {isPlaying ? (
                        <Volume2 size={18} color={Theme.colors.background} />
                      ) : isSong ? (
                        <Play
                          size={18}
                          color={Theme.colors.background}
                          fill={Theme.colors.background}
                        />
                      ) : (
                        <ChevronRight
                          size={20}
                          color={Theme.colors.background}
                        />
                      )}
                    </View>
                  </LinearGradient>
                </Pressable>
              );
            })()}
          </View>

          {topSongs.length > 0 ? (
            <View style={styles.topSongsCol}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>SONGS</Text>
                <Pressable
                  onPress={() => onFocusSection("songs")}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.seeAllBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.seeAllText}>See all</Text>
                  <ChevronRight size={14} color={Theme.colors.primary} />
                </Pressable>
              </View>

              <View style={styles.songsStack}>
                {topSongs.map((song, idx) => (
                  <SongSmallCard
                    key={`top-song-${String(song.id ?? song._id ?? idx)}`}
                    isActive={activeMediaId === song.id}
                    title={getSearchItemName(song)}
                    image={getSearchItemImage(song) as any}
                    number={idx + 1}
                    song={song}
                    onPress={() => onPlaySong(idx, songs)}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Albums Grid Section */}
      {visibleAlbums.length > 0 ? (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>ALBUMS</Text>
            <Pressable
              onPress={() => onFocusSection("albums")}
              hitSlop={8}
              style={({ pressed }) => [
                styles.seeAllBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color={Theme.colors.primary} />
            </Pressable>
          </View>

          <View style={styles.collectionGrid}>
            {visibleAlbums.map((item, idx) =>
              renderCollectionTile(item, "album", idx),
            )}
          </View>
        </View>
      ) : null}

      {/* Playlists Grid Section */}
      {visiblePlaylists.length > 0 ? (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>PLAYLISTS</Text>
            <Pressable
              onPress={() => onFocusSection("playlists")}
              hitSlop={8}
              style={({ pressed }) => [
                styles.seeAllBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color={Theme.colors.primary} />
            </Pressable>
          </View>

          <View style={styles.collectionGrid}>
            {visiblePlaylists.map((item, idx) =>
              renderCollectionTile(item, "playlist", idx),
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
};

export const MemoizedSearchOverviewResults = memo(SearchOverviewResults);

const useStyles = (isLargeScreen: boolean, collectionCols: number) => {
  const { Theme } = useTheme();
  const cardWidth =
    collectionCols === 4
      ? "24.2%"
      : collectionCols === 3
        ? "32.4%"
        : "48.8%";

  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          paddingHorizontal: isLargeScreen ? 16 : 10,
          paddingTop: 6,
          paddingBottom: 120,
          gap: 20,
        },

        topBento: {
          flexDirection: isLargeScreen ? "row" : "column",
          gap: 16,
          alignItems: "stretch",
        },

        topResultCol: {
          flex: isLargeScreen ? 0.9 : undefined,
          gap: 10,
        },

        topSongsCol: {
          flex: isLargeScreen ? 1.35 : undefined,
          gap: 10,
        },

        sectionBlock: {
          gap: 10,
        },

        sectionHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        sectionTitleRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        },

        sectionTitle: {
          fontSize: 11,
          fontWeight: "800",
          letterSpacing: 1.1,
          color: withOpacity(Theme.colors.text, 0.72),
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

        spotlightWrap: {
          flex: isLargeScreen ? 1 : undefined,
          borderRadius: 22,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        spotlightCard: {
          flex: isLargeScreen ? 1 : undefined,
          padding: isLargeScreen ? 18 : 14,
          flexDirection: isLargeScreen ? "column" : "row",
          alignItems: isLargeScreen ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: 14,
        },

        spotlightArtWrap: {
          width: isLargeScreen ? 96 : 72,
          height: isLargeScreen ? 96 : 72,
          borderRadius: 16,
          overflow: "hidden",
          backgroundColor: withOpacity(Theme.colors.text, 0.06),
        },

        spotlightArt: {
          width: "100%",
          height: "100%",
        },

        spotlightArtPlaceholder: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
        },

        spotlightCopy: {
          flex: 1,
          gap: 4,
          alignItems: "flex-start",
        },

        spotlightTypePill: {
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.background, 0.65),
        },

        spotlightTypeText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 1,
          color: Theme.colors.primary,
        },

        spotlightTitle: {
          fontSize: isLargeScreen ? 20 : 16,
          fontWeight: "800",
          color: Theme.colors.text,
          letterSpacing: -0.3,
        },

        spotlightSub: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.7),
        },

        spotlightPlayCircle: {
          width: 42,
          height: 42,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
          alignSelf: isLargeScreen ? "flex-end" : "center",
        },

        songsStack: {
          gap: 8,
        },

        collectionGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        collectionCard: {
          width: cardWidth,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          padding: 8,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.04),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.08),
        },

        collectionArtwork: {
          width: 44,
          height: 44,
          borderRadius: 10,
          overflow: "hidden",
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
          alignItems: "center",
          justifyContent: "center",
        },

        collectionImage: {
          width: "100%",
          height: "100%",
        },

        collectionInfo: {
          flex: 1,
          gap: 4,
          alignItems: "flex-start",
        },

        collectionTitle: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        collectionBadge: {
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
        },

        collectionBadgeText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.7,
          color: Theme.colors.primary,
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen, cardWidth],
  );
};
