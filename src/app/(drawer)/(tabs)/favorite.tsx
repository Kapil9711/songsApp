import { Container } from "@/components/container";
import Loading from "@/components/loading";
import NowPlayingBackground from "@/components/nowPlayingBackground";
import { SongSmallCard } from "@/components/songs/songSmalCard";
import { api } from "@/config/network/api.config";
import { endpoints } from "@/config/network/endpoints";
import { SafeSide } from "@/hooks/useInsetStyle";
import { withOpacity } from "@/screens/auth";
import {
  FAVORITES_LARGE_BREAKPOINT,
  MemoizedFavoritesHeroPanel,
} from "@/screens/favorites/components/FavoritesHeroPanel";
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { convertSongListToPlayerList } from "@/utils/convertSongListToPlayerList";
import { handleSongPlay } from "@/utils/handleSongPlay";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Heart, Music2 } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

export default function FavoritesScreen() {
  const { Theme } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= FAVORITES_LARGE_BREAKPOINT;
  const trackColumns = width >= 1080 ? 2 : 1;
  const styles = useStyles(isLargeScreen);

  const [filterQuery, setFilterQuery] = useState("");
  const { data: favoriteData, isLoading: isLoadingFavorite } =
    useFavoriteQuery();

  const favorites: any[] = favoriteData?.favorite ?? [];
  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);

  const coverImages = useMemo(() => {
    const urls: string[] = [];
    for (const item of favorites) {
      const url =
        item?.image?.[2]?.url ?? item?.image?.[1]?.url ?? item?.image?.[0]?.url;
      if (url && !urls.includes(url)) {
        urls.push(url);
      }
      if (urls.length >= 4) break;
    }
    return urls;
  }, [favorites]);

  const filteredFavorites = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return favorites;

    return favorites.filter((item) => {
      const title = String(item?.name ?? "").toLowerCase();
      const artistList = Array.isArray(item?.artists?.primary)
        ? item.artists.primary.map((a: any) => a.name).join(" ").toLowerCase()
        : "";
      return title.includes(q) || artistList.includes(q);
    });
  }, [favorites, filterQuery]);

  const playerList = useMemo(
    () => convertSongListToPlayerList(filteredFavorites),
    [filteredFavorites],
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
    ({ item, index }: { item: any; index: number }) => {
      const isActive = activeMediaId === item?.id;

      return (
        <View style={styles.songCell}>
          <SongSmallCard
            isActive={isActive}
            title={item?.name ?? ""}
            image={
              item?.image?.[2]?.url ??
              item?.image?.[1]?.url ??
              item?.image?.[0]?.url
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
    <MemoizedFavoritesHeroPanel
      totalCount={favorites.length}
      coverImages={coverImages}
      filterQuery={filterQuery}
      onChangeFilter={setFilterQuery}
      onPlayAll={handlePlayAll}
      onShuffle={handleShuffle}
      isLargeScreen={isLargeScreen}
    />
  );

  const emptyComponent = (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        {filterQuery.trim() ? (
          <Music2 size={26} color={Theme.colors.primary} />
        ) : (
          <Heart size={26} color={Theme.colors.primary} />
        )}
      </View>

      <Text style={styles.emptyTitle}>
        {filterQuery.trim() ? "No matching songs" : "No favorites yet"}
      </Text>

      <Text style={styles.emptyDescription}>
        {filterQuery.trim()
          ? `Nothing in your favorites matches "${filterQuery.trim()}".`
          : "Tap the heart on any song you love to save it here."}
      </Text>

      <Pressable
        onPress={() => {
          if (filterQuery.trim()) {
            setFilterQuery("");
          } else {
            router.push("/(drawer)/(tabs)/home" as any);
          }
        }}
        style={({ pressed }) => [
          styles.emptyButton,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.emptyButtonText}>
          {filterQuery.trim() ? "Clear filter" : "Explore music"}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <Container
      style={{
        maxWidth: isLargeScreen ? 1280 : "100%",
        backgroundColor: Theme.colors.background,
      }}
      insetStyle={{ ...SafeSide, bottom: false }}
    >
      <NowPlayingBackground />
      <Loading loading={isLoadingFavorite} />

      <View style={styles.screen}>
        {isLargeScreen ? (
          <View style={styles.splitLayout}>
            <View style={styles.leftColumn}>{heroPanel}</View>

            <View style={styles.rightColumn}>
              <FlatList
                key={`fav-large-${trackColumns}`}
                data={filteredFavorites}
                numColumns={trackColumns}
                columnWrapperStyle={
                  trackColumns > 1 ? styles.columnWrapper : undefined
                }
                keyExtractor={(item: any, index) =>
                  String(item?.id ?? item?._id ?? item?.name ?? index)
                }
                renderItem={renderSong}
                ListHeaderComponent={
                  filteredFavorites.length > 0 ? (
                    <View style={styles.listHeader}>
                      <Text style={styles.listHeaderTitle}>Saved Tracks</Text>
                      <Text style={styles.listHeaderCount}>
                        {filteredFavorites.length}{" "}
                        {filteredFavorites.length === 1 ? "song" : "songs"}
                      </Text>
                    </View>
                  ) : undefined
                }
                ListEmptyComponent={!isLoadingFavorite ? emptyComponent : undefined}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContentLarge}
                keyboardShouldPersistTaps="handled"
                extraData={activeMediaId}
              />
            </View>
          </View>
        ) : (
          <FlatList
            key="fav-mobile-1"
            data={filteredFavorites}
            keyExtractor={(item: any, index) =>
              String(item?.id ?? item?._id ?? item?.name ?? index)
            }
            renderItem={renderSong}
            ListHeaderComponent={
              <View style={styles.mobileHeaderWrap}>{heroPanel}</View>
            }
            ListEmptyComponent={!isLoadingFavorite ? emptyComponent : undefined}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContentMobile}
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
          paddingBottom: 120,
        },

        rightColumn: {
          flex: 1,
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

        emptyButton: {
          marginTop: 8,
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        emptyButtonText: {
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

export const useFavoriteQuery = () => {
  return useQuery({
    queryKey: ["favorite"],
    queryFn: async () => {
      const { data } = await api.get(endpoints.api.favorite, {
        params: { page: 1, pageSize: 100 },
      });

      if (!data?.success || !Array.isArray(data.data)) {
        return { favorite: [], songListForPlayer: [] };
      }

      const formatedFavorite = data?.data?.map((item: any) => {
        return { ...item, id: item?.songId, artists: item?.artist };
      });

      const songListForPlayer: any[] =
        convertSongListToPlayerList(formatedFavorite);

      const favoriteIdMap: any = {};
      formatedFavorite?.forEach((item: any) => {
        favoriteIdMap[item.id] = true;
      });

      return {
        favorite: formatedFavorite,
        songListForPlayer,
        favoriteIdMap,
      };
    },
  });
};

export const useAddFavoriteMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["addFavorite"],

    mutationFn: async (payload: {
      name: string;
      songId: string;
      downloadUrl: any[];
      image: any[];
      artist: any;
    }) => {
      const { data } = await api.post(endpoints.api.favorite, payload);

      return data;
    },

    onMutate: async (newFavorite) => {
      await queryClient.cancelQueries({
        queryKey: ["favorite"],
      });

      const previousFavorites = queryClient.getQueryData<
        Awaited<ReturnType<typeof useFavoriteQuery>>
      >(["favorite"]);

      queryClient.setQueryData(["favorite"], (old: any) => {
        if (!old) return old;

        const favorites = old.favorite;

        if (!Array.isArray(favorites)) {
          return old;
        }

        const alreadyExists = favorites.some(
          (item: any) => item.songId === newFavorite.songId,
        );

        let updatedFavorites: any[];

        if (alreadyExists) {
          // Remove the existing favorite.
          updatedFavorites = favorites.filter(
            (item: any) => item.songId !== newFavorite.songId,
          );
        } else {
          // Add the new favorite.
          updatedFavorites = [...favorites, newFavorite];
        }

        // Rebuild the player list and ID map.
        const songListForPlayer = convertSongListToPlayerList(updatedFavorites);

        const favoriteIdMap = updatedFavorites.reduce(
          (map: Record<string, boolean>, item: any) => {
            map[item.songId] = true;
            return map;
          },
          {},
        );

        return {
          ...old,
          favorite: updatedFavorites,
          songListForPlayer,
          favoriteIdMap,
        };
      });

      return { previousFavorites };
    },

    onError: (_error, _newFavorite, context) => {
      if (context?.previousFavorites !== undefined) {
        queryClient.setQueryData(["favorite"], context.previousFavorites);
      }
    },

    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["favorite"],
      });
    },
  });
};

export const useFriendQuery = () => {
  return useQuery({
    queryKey: ["friend"],
    queryFn: async () => {
      const { data } = await api.get(endpoints.api.friend);

      if (data.success) {
        return (
          data.friends?.filter(
            (item: any) =>
              item?.user?.isFavouritePublic && item?.user?.favorite?.length,
          ) ?? []
        );
      }

      return [];
    },
  });
};
