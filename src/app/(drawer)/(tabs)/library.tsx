import { Container } from "@/components/container";
import Loading from "@/components/loading";
import NowPlayingBackground from "@/components/nowPlayingBackground";
import { SongSmallCard } from "@/components/songs/songSmalCard";
import { SafeSide } from "@/hooks/useInsetStyle";
import { withOpacity } from "@/screens/auth";
import {
  DOWNLOADS_LARGE_BREAKPOINT,
  MemoizedDownloadsHeroPanel,
} from "@/screens/library/components/DownloadsHeroPanel";
import { useDownloadStore } from "@/store/donwload.store";
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { convertSongListToPlayerList } from "@/utils/convertSongListToPlayerList";
import { downloadService } from "@/utils/download.service";
import { handleSongPlay } from "@/utils/handleSongPlay";
import { useFocusEffect } from "expo-router";
import { CloudOff, Music2, RefreshCw } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

export default function DownloadedSongsScreen() {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= DOWNLOADS_LARGE_BREAKPOINT;
  const trackColumns = width >= 1080 ? 2 : 1;
  const styles = useStyles(isLargeScreen);

  const songs = useDownloadStore((state) => state.downloadedSongs);
  const setDownloadedSongs = useDownloadStore(
    (state) => state.setDownloadedSongs,
  );
  const isLoading = useDownloadStore((state) => state.isLoading);
  const setLoading = useDownloadStore((state) => state.setLoading);

  const [filterQuery, setFilterQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);

  const loadDownloadedSongs = useCallback(
    async (refresh = false) => {
      try {
        setError(null);
        if (refresh) {
          setIsRefreshing(true);
        } else {
          setLoading(true);
        }

        const downloaded = await downloadService.getDownloadedSongs();
        setDownloadedSongs(downloaded);
      } catch (err) {
        console.error("Failed to load downloaded songs:", err);
        setError(
          "Couldn't load your downloaded songs. Pull down to try again.",
        );
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [setDownloadedSongs, setLoading],
  );

  useFocusEffect(
    useCallback(() => {
      void loadDownloadedSongs();
    }, [loadDownloadedSongs]),
  );

  const playableSongs = useMemo(
    () =>
      songs.map((song) => ({
        ...song,
        id: String(song.id),
        name: song.name ?? "Unknown song",
        downloadUrl: [
          { url: song.localUri, quality: "320kbps" },
          { url: song.localUri, quality: "320kbps" },
          { url: song.localUri, quality: "320kbps" },
          { url: song.localUri, quality: "320kbps" },
          { url: song.localUri, quality: "320kbps" },
        ],
        image: song.image,
      })),
    [songs],
  );

  const coverImages = useMemo(() => {
    const urls: string[] = [];
    for (const item of playableSongs) {
      const url =
        item?.image?.[2]?.url ?? item?.image?.[1]?.url ?? item?.image?.[0]?.url;
      if (url && !urls.includes(url)) {
        urls.push(url);
      }
      if (urls.length >= 4) break;
    }
    return urls;
  }, [playableSongs]);

  const filteredSongs = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return playableSongs;

    return playableSongs.filter((song) => {
      const title = String(song.name ?? "").toLowerCase();
      const artistList = Array.isArray((song as any)?.artists?.primary)
        ? (song as any).artists.primary
            .map((a: any) => a.name)
            .join(" ")
            .toLowerCase()
        : "";
      return title.includes(q) || artistList.includes(q);
    });
  }, [playableSongs, filterQuery]);

  const playerList = useMemo(
    () => convertSongListToPlayerList(filteredSongs),
    [filteredSongs],
  );

  const handlePlayAll = useCallback(() => {
    if (!playerList.length) return;
    void handleSongPlay(0, playerList);
  }, [playerList]);

  const handleShuffle = useCallback(() => {
    if (!playerList.length) return;
    const randomIndex = Math.floor(Math.random() * playerList.length);
    void handleSongPlay(randomIndex, playerList);
  }, [playerList]);

  const renderSong = useCallback(
    ({
      item,
      index,
    }: {
      item: (typeof playableSongs)[number];
      index: number;
    }) => {
      const isActive = activeMediaId === item.id;

      return (
        <View style={styles.songCell}>
          <SongSmallCard
            isShowButton={false}
            isActive={isActive}
            title={item.name ?? "Unknown song"}
            image={
              item.image?.[2]?.url ??
              item.image?.[1]?.url ??
              item.image?.[0]?.url
            }
            number={index + 1}
            song={item}
            onPress={() => handleSongPlay(index, playerList)}
          />
        </View>
      );
    },
    [activeMediaId, playerList, styles.songCell],
  );

  const heroPanel = (
    <MemoizedDownloadsHeroPanel
      totalCount={playableSongs.length}
      coverImages={coverImages}
      filterQuery={filterQuery}
      onChangeFilter={setFilterQuery}
      onPlayAll={handlePlayAll}
      onShuffle={handleShuffle}
      isLargeScreen={isLargeScreen}
    />
  );

  const emptyComponent = !isLoading ? (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        {filterQuery.trim() ? (
          <Music2 size={26} color={Theme.colors.primary} />
        ) : (
          <CloudOff size={26} color={Theme.colors.primary} />
        )}
      </View>

      <Text style={styles.emptyTitle}>
        {error
          ? "Something went wrong"
          : filterQuery.trim()
            ? "No matching downloads"
            : "No downloads yet"}
      </Text>

      <Text style={styles.emptyDescription}>
        {error
          ? error
          : filterQuery.trim()
            ? `Nothing in your downloads matches "${filterQuery.trim()}".`
            : "Songs you download will appear here, ready to play offline."}
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (filterQuery.trim()) {
            setFilterQuery("");
          } else {
            void loadDownloadedSongs(true);
          }
        }}
        style={({ pressed }) => [
          styles.actionButton,
          pressed && styles.pressed,
        ]}
      >
        {!filterQuery.trim() ? (
          <RefreshCw size={14} color={Theme.colors.background} />
        ) : null}
        <Text style={styles.actionButtonText}>
          {filterQuery.trim() ? "Clear filter" : "Refresh"}
        </Text>
      </Pressable>
    </View>
  ) : undefined;

  return (
    <Container
      style={{
        maxWidth: isLargeScreen ? 1280 : "100%",
        backgroundColor: Theme.colors.background,
      }}
      insetStyle={{
        ...SafeSide,
        bottom: false,
      }}
    >
      <NowPlayingBackground />
      <Loading loading={isLoading} />

      <View style={styles.screen}>
        {isLargeScreen ? (
          <View style={styles.splitLayout}>
            <ScrollView
              style={styles.leftColumn}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.leftScroll}
            >
              {heroPanel}
            </ScrollView>

            <View style={styles.rightColumn}>
              <FlatList
                key={`dl-large-${trackColumns}`}
                data={filteredSongs}
                numColumns={trackColumns}
                columnWrapperStyle={
                  trackColumns > 1 ? styles.columnWrapper : undefined
                }
                keyExtractor={(item, index) =>
                  String(item.id ?? item.localUri ?? index)
                }
                renderItem={renderSong}
                ListHeaderComponent={
                  filteredSongs.length > 0 ? (
                    <View style={styles.listHeader}>
                      <Text style={styles.listHeaderTitle}>Offline Tracks</Text>
                      <Text style={styles.listHeaderCount}>
                        {filteredSongs.length}{" "}
                        {filteredSongs.length === 1 ? "track" : "tracks"}
                      </Text>
                    </View>
                  ) : undefined
                }
                ListEmptyComponent={emptyComponent}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContentLarge}
                refreshControl={
                  <RefreshControl
                    refreshing={isRefreshing}
                    onRefresh={() => void loadDownloadedSongs(true)}
                    tintColor={Theme.colors.primary}
                    colors={[Theme.colors.primary]}
                  />
                }
                keyboardShouldPersistTaps="handled"
                extraData={activeMediaId}
              />
            </View>
          </View>
        ) : (
          <FlatList
            key="dl-mobile-1"
            data={filteredSongs}
            keyExtractor={(item, index) =>
              String(item.id ?? item.localUri ?? index)
            }
            renderItem={renderSong}
            ListHeaderComponent={
              <View style={styles.mobileHeaderWrap}>{heroPanel}</View>
            }
            ListEmptyComponent={emptyComponent}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContentMobile}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => void loadDownloadedSongs(true)}
                tintColor={Theme.colors.primary}
                colors={[Theme.colors.primary]}
              />
            }
            keyboardShouldPersistTaps="handled"
            extraData={activeMediaId}
          />
        )}
      </View>
    </Container>
  );
}

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          minHeight: 0,
        },

        splitLayout: {
          flex: 1,
          flexDirection: "row",
          paddingHorizontal: 16,
          paddingTop: 14,
          gap: 20,
        },

        leftColumn: {
          flex: 0.85,
          minWidth: 260,
          maxWidth: 340,
        },

        leftScroll: {
          paddingBottom: 120,
        },

        rightColumn: {
          flex: 1.45,
          minWidth: 0,
        },

        listHeader: {
          flexDirection: "row",
          alignItems: "baseline",
          justifyContent: "space-between",
          paddingBottom: 10,
        },

        listHeaderTitle: {
          fontSize: 18,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        listHeaderCount: {
          fontSize: 12,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.6),
        },

        mobileHeaderWrap: {
          paddingTop: 10,
          paddingBottom: 14,
        },

        listContentMobile: {
          paddingHorizontal: 10,
          paddingBottom: 120,
          gap: 8,
          flexGrow: 1,
        },

        listContentLarge: {
          paddingBottom: 120,
          gap: 8,
          flexGrow: 1,
        },

        columnWrapper: {
          gap: 10,
        },

        songCell: {
          flex: 1,
        },

        emptyState: {
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: isLargeScreen ? 72 : 48,
          paddingHorizontal: 24,
          gap: 10,
        },

        emptyIcon: {
          width: 58,
          height: 58,
          borderRadius: 18,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 4,
        },

        emptyTitle: {
          fontSize: 18,
          fontWeight: "800",
          color: Theme.colors.text,
          textAlign: "center",
        },

        emptyDescription: {
          fontSize: 13,
          lineHeight: 20,
          color: withOpacity(Theme.colors.text, 0.65),
          textAlign: "center",
          maxWidth: 320,
        },

        actionButton: {
          marginTop: 8,
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        actionButtonText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen],
  );
};
