import { Container } from "@/components/container";
import NowPlayingBackground from "@/components/nowPlayingBackground";
import { SongSmallCard } from "@/components/songs/songSmalCard";
import { SafeSide } from "@/hooks/useInsetStyle";
import { withOpacity } from "@/screens/auth";
import {
  useAlbumsSearchQuery,
  usePlaylistsSearchQuery,
  useSongsSearchQuery,
} from "@/screens/search/api/api.queries";
import {
  MemoizedSearchDiscovery,
  SEARCH_LARGE_BREAKPOINT,
} from "@/screens/search/components/SearchDiscovery";
import {
  MemoizedSearchOverviewResults,
  SearchFocusSection,
  SearchItem,
  getSearchItemImage,
  getSearchItemName,
} from "@/screens/search/components/SearchOverviewResults";
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { handleSongPlay } from "@/utils/handleSongPlay";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { ArrowLeft, Disc3, ListMusic, Search, X } from "lucide-react-native";
import {
  ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

const RECENT_SEARCHES_KEY = "@riffly/recent-searches";
const MAX_RECENT_SEARCHES = 6;

const getCollectionColumns = (width: number) => {
  if (width >= 1080) return 4;
  if (width >= SEARCH_LARGE_BREAKPOINT) return 3;
  return 2;
};

export default function SearchScreen() {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= SEARCH_LARGE_BREAKPOINT;
  const collectionColumns = getCollectionColumns(width);
  const styles = useStyles(isLargeScreen);
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [focusSection, setFocusSection] =
    useState<SearchFocusSection>("overview");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentSearchesLoaded, setRecentSearchesLoaded] = useState(false);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    const loadRecentSearches = async () => {
      try {
        const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
        if (mounted && stored) {
          const parsed: unknown = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(
              (value): value is string => typeof value === "string",
            );
            setRecentSearches(valid.slice(0, MAX_RECENT_SEARCHES));
          }
        }
      } catch (error) {
        console.warn("Failed to load recent searches", error);
      } finally {
        if (mounted) setRecentSearchesLoaded(true);
      }
    };

    void loadRecentSearches();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!recentSearchesLoaded) return;
    AsyncStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(recentSearches),
    ).catch((error) => {
      console.warn("Failed to save recent searches", error);
    });
  }, [recentSearches, recentSearchesLoaded]);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (trimmedQuery === debouncedQuery) {
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);
    const timeout = setTimeout(() => {
      setDebouncedQuery(trimmedQuery);
      setFocusSection("overview");
      setIsDebouncing(false);
    }, 350);

    return () => clearTimeout(timeout);
  }, [query, debouncedQuery]);

  const searchParams = useMemo(
    () => ({
      limit: 10,
      query: debouncedQuery,
    }),
    [debouncedQuery],
  );

  const songsQuery = useSongsSearchQuery(searchParams);
  const albumsQuery = useAlbumsSearchQuery(searchParams);
  const playlistsQuery = usePlaylistsSearchQuery(searchParams);

  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);
  const showResults = debouncedQuery.length > 0;

  useEffect(() => {
    scrollY.setValue(0);
  }, [showResults, focusSection, scrollY]);

  const eyebrowOpacity = scrollY.interpolate({
    inputRange: [0, 36],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const eyebrowMaxHeight = scrollY.interpolate({
    inputRange: [0, 36],
    outputRange: [28, 0],
    extrapolate: "clamp",
  });

  const eyebrowMarginBottom = scrollY.interpolate({
    inputRange: [0, 36],
    outputRange: [6, 0],
    extrapolate: "clamp",
  });

  const headingFontSize = scrollY.interpolate({
    inputRange: [0, 48],
    outputRange: [isLargeScreen ? 32 : 28, 18],
    extrapolate: "clamp",
  });

  const handleScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: false,
      }),
    [scrollY],
  );

  const songs = useMemo(
    () => songsQuery.data?.pages.flat() ?? [],
    [songsQuery.data],
  );

  const albums = useMemo(
    () => albumsQuery.data?.pages.flat() ?? [],
    [albumsQuery.data],
  );

  const playlists = useMemo(
    () => playlistsQuery.data?.pages.flat() ?? [],
    [playlistsQuery.data],
  );

  const totalOverviewCount = songs.length + albums.length + playlists.length;

  const activeQuery =
    focusSection === "songs"
      ? songsQuery
      : focusSection === "albums"
        ? albumsQuery
        : focusSection === "playlists"
          ? playlistsQuery
          : null;

  const focusedItems: SearchItem[] = useMemo(() => {
    if (focusSection === "songs") return songs;
    if (focusSection === "albums") return albums;
    if (focusSection === "playlists") return playlists;
    return [];
  }, [focusSection, songs, albums, playlists]);

  const isOverviewLoading =
    showResults &&
    focusSection === "overview" &&
    (isDebouncing ||
      ((songsQuery.isPending ||
        albumsQuery.isPending ||
        playlistsQuery.isPending) &&
        totalOverviewCount === 0));

  const isFocusedLoading =
    showResults &&
    focusSection !== "overview" &&
    (isDebouncing || (Boolean(activeQuery?.isPending) && focusedItems.length === 0));

  const handleSearch = useCallback((value: string) => {
    setQuery(value);
  }, []);

  const rememberSearch = useCallback((value: string) => {
    const normalized = value.trim().replace(/\s+/g, " ");
    if (!normalized) return;

    setRecentSearches((previous) =>
      [
        normalized,
        ...previous.filter(
          (entry) => entry.toLowerCase() !== normalized.toLowerCase(),
        ),
      ].slice(0, MAX_RECENT_SEARCHES),
    );
  }, []);

  useEffect(() => {
    if (debouncedQuery.trim() && !isDebouncing) {
      rememberSearch(debouncedQuery);
    }
  }, [debouncedQuery, isDebouncing, rememberSearch]);

  const selectSearch = useCallback(
    (value: string) => {
      rememberSearch(value);
      setQuery(value);
      setDebouncedQuery(value.trim());
      setFocusSection("overview");
      setIsDebouncing(false);
      inputRef.current?.focus();
    },
    [rememberSearch],
  );

  const removeRecent = useCallback((value: string) => {
    setRecentSearches((prev) =>
      prev.filter((entry) => entry.toLowerCase() !== value.toLowerCase()),
    );
  }, []);

  const clearSearch = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setFocusSection("overview");
    setIsDebouncing(false);
    inputRef.current?.focus();
  }, []);

  const handlePlaySong = useCallback(
    (index: number, list: SearchItem[]) => {
      Keyboard.dismiss();
      rememberSearch(debouncedQuery || getSearchItemName(list[index] ?? {}));
      void handleSongPlay(index, list, true);
    },
    [debouncedQuery, rememberSearch],
  );

  const handleOpenCollection = useCallback(
    (item: SearchItem, kind: "album" | "playlist") => {
      const name = getSearchItemName(item);
      rememberSearch(debouncedQuery || name);
      router.push({
        pathname: "/(drawer)/(tabs)/search/song",
        params: {
          id: item.id ?? item._id,
          isAlbum: kind === "album" ? 1 : 0,
        },
      });
    },
    [debouncedQuery, rememberSearch, router],
  );

  const handleLoadMore = useCallback(() => {
    if (!showResults || focusSection === "overview") return;
    if (activeQuery?.hasNextPage && !activeQuery.isFetching) {
      void activeQuery.fetchNextPage();
    }
  }, [showResults, focusSection, activeQuery]);

  const focusedNumColumns =
    focusSection === "songs"
      ? isLargeScreen
        ? 2
        : 1
      : collectionColumns;

  const renderFocusedItem = useCallback(
    ({ item, index }: { item: SearchItem; index: number }) => {
      if (focusSection === "songs") {
        return (
          <View style={styles.resultCell}>
            <SongSmallCard
              isActive={activeMediaId === item.id}
              title={getSearchItemName(item)}
              image={getSearchItemImage(item) as any}
              number={index + 1}
              song={item}
              onPress={() => handlePlaySong(index, focusedItems)}
            />
          </View>
        );
      }

      const isAlbum = focusSection === "albums";
      const name = getSearchItemName(item);
      const image = getSearchItemImage(item);

      return (
        <Pressable
          onPress={() =>
            handleOpenCollection(item, isAlbum ? "album" : "playlist")
          }
          style={({ pressed }) => [
            styles.resultCell,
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
    },
    [
      focusSection,
      styles,
      activeMediaId,
      focusedItems,
      handlePlaySong,
      handleOpenCollection,
      Theme,
    ],
  );

  return (
    <Container
      style={{
        maxWidth: isLargeScreen ? 1200 : "100%",
        backgroundColor: Theme.colors.background,
      }}
      insetStyle={{
        ...SafeSide,
        bottom: false,
      }}
    >
      <NowPlayingBackground />

      <View style={styles.screen}>
        {/* Pinned Search Header (eyebrow collapses & heading shrinks on scroll; search bar stays fixed) */}
        <View style={styles.headerContainer}>
          <View style={styles.headerTopRow}>
            <View style={styles.titleBlock}>
              <Animated.View
                style={[
                  styles.eyebrowPill,
                  {
                    opacity: eyebrowOpacity,
                    maxHeight: eyebrowMaxHeight,
                    marginBottom: eyebrowMarginBottom,
                    overflow: "hidden",
                  },
                ]}
              >
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrowText}>RIFFLY SEARCH</Text>
              </Animated.View>
              <Animated.Text
                style={[styles.heading, { fontSize: headingFontSize }]}
              >
                Search<Text style={styles.dot}>.</Text>
              </Animated.Text>
            </View>

            <View style={styles.searchBar}>
              <Search size={18} color={Theme.colors.primary} />

              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={handleSearch}
                placeholder="Songs, artists, albums, playlists..."
                placeholderTextColor={withOpacity(Theme.colors.text, 0.45)}
                returnKeyType="search"
                autoCapitalize="none"
                autoCorrect={false}
                selectionColor={Theme.colors.primary}
                style={styles.input}
                accessibilityLabel="Search music"
              />

              {isDebouncing ? (
                <ActivityIndicator size="small" color={Theme.colors.primary} />
              ) : query.length > 0 ? (
                <Pressable onPress={clearSearch} hitSlop={10}>
                  <View style={styles.clearIconWrap}>
                    <X size={14} color={Theme.colors.background} />
                  </View>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        {/* Body */}
        {!showResults ? (
          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            <MemoizedSearchDiscovery
              recentSearches={recentSearches}
              onSelectSearch={selectSearch}
              onRemoveRecent={removeRecent}
              onClearRecent={() => setRecentSearches([])}
            />
          </Animated.ScrollView>
        ) : focusSection === "overview" ? (
          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {isOverviewLoading ? (
              <View style={styles.emptyState}>
                <ActivityIndicator size="large" color={Theme.colors.primary} />
                <Text style={styles.emptyTitle}>Finding your sound...</Text>
                <Text style={styles.emptyDescription}>
                  Searching songs, albums, and playlists for "{debouncedQuery}".
                </Text>
              </View>
            ) : totalOverviewCount === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Search size={26} color={Theme.colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No results found</Text>
                <Text style={styles.emptyDescription}>
                  We couldn't find anything for "{debouncedQuery}". Try another
                  keyword or vibe.
                </Text>
                <Pressable
                  onPress={clearSearch}
                  style={({ pressed }) => [
                    styles.resetButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.resetButtonText}>Explore music</Text>
                </Pressable>
              </View>
            ) : (
              <MemoizedSearchOverviewResults
                songs={songs}
                albums={albums}
                playlists={playlists}
                activeMediaId={activeMediaId}
                onPlaySong={handlePlaySong}
                onOpenCollection={handleOpenCollection}
                onFocusSection={setFocusSection}
              />
            )}
          </Animated.ScrollView>
        ) : (
          <Animated.FlatList<SearchItem>
            key={`focused-${focusSection}-${focusedNumColumns}`}
            data={focusedItems}
            numColumns={focusedNumColumns}
            columnWrapperStyle={
              focusedNumColumns > 1 ? styles.columnWrapper : undefined
            }
            keyExtractor={(item, index) =>
              `${focusSection}-${String(item.id ?? item._id ?? index)}`
            }
            renderItem={renderFocusedItem}
            contentContainerStyle={styles.resultsContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            ListHeaderComponent={
              <View style={styles.focusedHeader}>
                <Pressable
                  onPress={() => setFocusSection("overview")}
                  style={({ pressed }) => [
                    styles.backOverviewPill,
                    pressed && styles.pressed,
                  ]}
                >
                  <ArrowLeft size={14} color={Theme.colors.primary} />
                  <Text style={styles.backOverviewText}>All results</Text>
                </Pressable>

                <Text style={styles.focusedTitle}>
                  {focusSection.charAt(0).toUpperCase() + focusSection.slice(1)}{" "}
                  ({focusedItems.length})
                </Text>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                {isFocusedLoading ? (
                  <ActivityIndicator
                    size="large"
                    color={Theme.colors.primary}
                  />
                ) : (
                  <Text style={styles.emptyTitle}>
                    No {focusSection} found for "{debouncedQuery}"
                  </Text>
                )}
              </View>
            }
            ListFooterComponent={
              activeQuery?.isFetchingNextPage ? (
                <View style={styles.listFooter}>
                  <ActivityIndicator color={Theme.colors.primary} />
                  <Text style={styles.footerLoadingText}>Loading more...</Text>
                </View>
              ) : undefined
            }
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
        },

        headerContainer: {
          paddingHorizontal: isLargeScreen ? 16 : 10,
          paddingTop: 10,
          paddingBottom: 10,
          gap: 10,
        },

        headerTopRow: {
          flexDirection: isLargeScreen ? "row" : "column",
          alignItems: isLargeScreen ? "flex-end" : "stretch",
          justifyContent: "space-between",
          gap: isLargeScreen ? 24 : 10,
        },

        titleBlock: {
          gap: 0,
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

        heading: {
          fontSize: isLargeScreen ? 32 : 28,
          fontWeight: "800",
          letterSpacing: -0.6,
          color: Theme.colors.text,
        },

        dot: {
          color: Theme.colors.primary,
        },

        searchBar: {
          flex: isLargeScreen ? 1 : undefined,
          maxWidth: isLargeScreen ? 560 : undefined,
          minHeight: 50,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingHorizontal: 16,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
        },

        input: {
          flex: 1,
          fontSize: 15,
          color: Theme.colors.text,
          paddingVertical: 10,
        },

        clearIconWrap: {
          width: 22,
          height: 22,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.5),
          alignItems: "center",
          justifyContent: "center",
        },

        resultsContent: {
          paddingHorizontal: isLargeScreen ? 16 : 10,
          paddingBottom: 120,
          gap: 8,
        },

        columnWrapper: {
          gap: 8,
        },

        focusedHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: 6,
          gap: 10,
        },

        backOverviewPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
        },

        backOverviewText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        focusedTitle: {
          fontSize: 15,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        resultCell: {
          flex: 1,
        },

        collectionCard: {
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
          width: 42,
          height: 42,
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

        emptyState: {
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 56,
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
          maxWidth: 340,
        },

        resetButton: {
          marginTop: 8,
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },

        resetButtonText: {
          fontSize: 13,
          fontWeight: "700",
          color: Theme.colors.background,
        },

        listFooter: {
          paddingVertical: 18,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        },

        footerLoadingText: {
          fontSize: 13,
          color: withOpacity(Theme.colors.text, 0.65),
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen],
  );
};
