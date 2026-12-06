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
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { handleSongPlay } from "@/utils/handleSongPlay";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { ChevronRight, Disc3, ListMusic, Search, X } from "lucide-react-native";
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
  FlatList,
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

const CATEGORIES = ["All", "Songs", "Albums", "Playlists"] as const;

type SearchCategory = (typeof CATEGORIES)[number];

const RECENT_SEARCHES_KEY = "@riffly/recent-searches";
const MAX_RECENT_SEARCHES = 5;

type SearchItem = {
  id?: string | number;
  _id?: string;
  name?: string;
  title?: string;
  image?: { url?: string }[];
  imageUrl?: string;
  artwork?: string;
  [key: string]: any;
};

type SearchResult =
  | {
      kind: "song";
      item: SearchItem;
    }
  | {
      kind: "album";
      item: SearchItem;
    }
  | {
      kind: "playlist";
      item: SearchItem;
    };

type DisplayResultRow =
  | {
      rowType: "song";
      id: string;
      item: SearchItem;
    }
  | {
      rowType: "collection";
      id: string;
      kind: "album" | "playlist";
      item: SearchItem;
    }
  | {
      rowType: "collection-group";
      id: string;
      items: { kind: "album" | "playlist"; item: SearchItem }[];
    };

const getCollectionColumns = (width: number) => {
  if (width >= 1080) return 4;
  if (width >= SEARCH_LARGE_BREAKPOINT) return 3;
  return 2;
};

const getItemName = (item: SearchItem) => item.name ?? item.title ?? "Untitled";

const getItemImage = (item: SearchItem) =>
  item.image?.[2]?.url ??
  item.image?.[1]?.url ??
  item.image?.[0]?.url ??
  item.imageUrl ??
  item.artwork ??
  undefined;

export default function SearchScreen() {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= SEARCH_LARGE_BREAKPOINT;
  const collectionColumns = getCollectionColumns(width);
  const styles = useStyles(isLargeScreen);
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState<SearchCategory>("All");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recentSearchesLoaded, setRecentSearchesLoaded] = useState(false);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Restore recent searches from AsyncStorage.
  useEffect(() => {
    let mounted = true;

    const loadRecentSearches = async () => {
      try {
        const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);

        if (mounted && stored) {
          const parsed: unknown = JSON.parse(stored);

          if (Array.isArray(parsed)) {
            const validSearches = parsed.filter(
              (value): value is string => typeof value === "string",
            );
            setRecentSearches(validSearches.slice(0, MAX_RECENT_SEARCHES));
          }
        }
      } catch (error) {
        console.warn("Failed to load recent searches", error);
      } finally {
        if (mounted) {
          setRecentSearchesLoaded(true);
        }
      }
    };

    void loadRecentSearches();

    return () => {
      mounted = false;
    };
  }, []);

  // Persist recent searches after loading saved history.
  useEffect(() => {
    if (!recentSearchesLoaded) return;

    AsyncStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(recentSearches),
    ).catch((error) => {
      console.warn("Failed to save recent searches", error);
    });
  }, [recentSearches, recentSearchesLoaded]);

  // Debounce search input.
  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery === debouncedQuery) {
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);

    const timeout = setTimeout(() => {
      setDebouncedQuery(trimmedQuery);
      setIsDebouncing(false);
    }, 350);

    return () => {
      clearTimeout(timeout);
    };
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
  }, [showResults, scrollY]);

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

  const mixedResults = useMemo<SearchResult[]>(
    () => [
      ...songs.map((item: SearchItem) => ({ kind: "song" as const, item })),
      ...albums.map((item: SearchItem) => ({ kind: "album" as const, item })),
      ...playlists.map((item: SearchItem) => ({
        kind: "playlist" as const,
        item,
      })),
    ],
    [songs, albums, playlists],
  );

  const activeQuery =
    category === "Songs"
      ? songsQuery
      : category === "Albums"
        ? albumsQuery
        : category === "Playlists"
          ? playlistsQuery
          : null;

  const results = useMemo<SearchResult[]>(() => {
    if (category === "All") {
      return mixedResults;
    }

    return (activeQuery?.data?.pages.flat() ?? []).map((item: SearchItem) => ({
      kind:
        category === "Albums"
          ? ("album" as const)
          : category === "Playlists"
            ? ("playlist" as const)
            : ("song" as const),
      item,
    }));
  }, [category, mixedResults, activeQuery?.data]);

  const songResultsOnly = useMemo(
    () =>
      results
        .filter((r): r is Extract<SearchResult, { kind: "song" }> => r.kind === "song")
        .map((r) => r.item),
    [results],
  );

  const anyInitialPending =
    category === "All"
      ? songsQuery.isPending ||
        albumsQuery.isPending ||
        playlistsQuery.isPending
      : Boolean(activeQuery?.isPending);

  const anyFetching =
    category === "All"
      ? songsQuery.isFetching ||
        albumsQuery.isFetching ||
        playlistsQuery.isFetching
      : Boolean(activeQuery?.isFetching);

  const isFirstPageLoading =
    showResults &&
    (isDebouncing ||
      (anyInitialPending && results.length === 0) ||
      (anyFetching && results.length === 0));

  const isFetchingNextPage =
    category === "All"
      ? songsQuery.isFetchingNextPage ||
        albumsQuery.isFetchingNextPage ||
        playlistsQuery.isFetchingNextPage
      : Boolean(activeQuery?.isFetchingNextPage);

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
      setIsDebouncing(false);
      inputRef.current?.focus();
    },
    [rememberSearch],
  );

  const clearSearch = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setCategory("All");
    setIsDebouncing(false);
    inputRef.current?.focus();
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!showResults) return;

    if (category === "All") {
      if (songsQuery.hasNextPage && !songsQuery.isFetching) {
        void songsQuery.fetchNextPage();
      }
      if (albumsQuery.hasNextPage && !albumsQuery.isFetching) {
        void albumsQuery.fetchNextPage();
      }
      if (playlistsQuery.hasNextPage && !playlistsQuery.isFetching) {
        void playlistsQuery.fetchNextPage();
      }
      return;
    }

    if (activeQuery?.hasNextPage && !activeQuery.isFetching) {
      void activeQuery.fetchNextPage();
    }
  }, [
    showResults,
    category,
    songsQuery,
    albumsQuery,
    playlistsQuery,
    activeQuery,
  ]);

  const isCollectionTab = category === "Albums" || category === "Playlists";
  const activeNumColumns = isCollectionTab
    ? collectionColumns
    : category === "Songs" && isLargeScreen
      ? 2
      : 1;

  const displayRows = useMemo<DisplayResultRow[]>(() => {
    if (category === "All") {
      const songRows: DisplayResultRow[] = songs.map(
        (item: SearchItem, idx: number) => ({
          rowType: "song",
          id: `song-${String(item.id ?? item._id ?? idx)}`,
          item,
        }),
      );

      const allCollections = [
        ...albums.map((item: SearchItem) => ({
          kind: "album" as const,
          item,
        })),
        ...playlists.map((item: SearchItem) => ({
          kind: "playlist" as const,
          item,
        })),
      ];

      const groupedCollections: DisplayResultRow[] = [];
      for (let i = 0; i < allCollections.length; i += collectionColumns) {
        const chunk = allCollections.slice(i, i + collectionColumns);
        groupedCollections.push({
          rowType: "collection-group",
          id: `col-group-${i}`,
          items: chunk,
        });
      }

      return [...songRows, ...groupedCollections];
    }

    return results.map((res, idx) => {
      const id = String(res.item.id ?? res.item._id ?? idx);
      if (res.kind === "song") {
        return { rowType: "song", id: `song-${id}`, item: res.item };
      }
      return {
        rowType: "collection",
        id: `${res.kind}-${id}`,
        kind: res.kind,
        item: res.item,
      };
    });
  }, [category, songs, albums, playlists, collectionColumns, results]);

  const renderCollectionCard = useCallback(
    (
      item: SearchItem,
      collectionKind: "album" | "playlist",
      key?: string,
    ) => {
      const name = getItemName(item);
      const image = getItemImage(item);
      const id = item.id ?? item._id;
      const isAlbum = collectionKind === "album";

      return (
        <Pressable
          key={key}
          onPress={() => {
            rememberSearch(debouncedQuery || name);
            router.push({
              pathname: "/(drawer)/(tabs)/search/song",
              params: {
                id,
                isAlbum: isAlbum ? 1 : 0,
              },
            });
          }}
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
    [styles, rememberSearch, debouncedQuery, router, Theme],
  );

  const renderResultItem = useCallback(
    ({ item }: { item: DisplayResultRow }) => {
      if (item.rowType === "song") {
        const songIndex = Math.max(
          songResultsOnly.findIndex((s) => s.id === item.item.id),
          0,
        );

        return (
          <View style={styles.resultCell}>
            <SongSmallCard
              isActive={activeMediaId === item.item.id}
              title={getItemName(item.item)}
              image={getItemImage(item.item) as any}
              number={songIndex + 1}
              song={item.item}
              onPress={() => {
                Keyboard.dismiss();
                rememberSearch(debouncedQuery || getItemName(item.item));
                void handleSongPlay(songIndex, songResultsOnly, true);
              }}
            />
          </View>
        );
      }

      if (item.rowType === "collection-group") {
        const emptySlots = collectionColumns - item.items.length;
        return (
          <View style={styles.collectionGroupRow}>
            {item.items.map((entry, idx) =>
              renderCollectionCard(
                entry.item,
                entry.kind,
                `${item.id}-${String(entry.item.id ?? entry.item._id ?? idx)}`,
              ),
            )}
            {emptySlots > 0
              ? Array.from({ length: emptySlots }).map((_, idx) => (
                  <View key={`spacer-${idx}`} style={styles.resultCell} />
                ))
              : null}
          </View>
        );
      }

      return renderCollectionCard(item.item, item.kind);
    },
    [
      styles,
      songResultsOnly,
      activeMediaId,
      rememberSearch,
      debouncedQuery,
      collectionColumns,
      renderCollectionCard,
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

        {/* Body: Discovery vs Results (category tabs scroll with content) */}
        {!showResults ? (
          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            <View style={styles.categoryWrapDiscovery}>
              {CATEGORIES.map((item) => {
                const active = category === item;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setCategory(item)}
                    style={({ pressed }) => [
                      styles.categoryChip,
                      active && styles.categoryChipActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        active && styles.categoryTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <MemoizedSearchDiscovery
              recentSearches={recentSearches}
              onSelectSearch={selectSearch}
              onClearRecent={() => setRecentSearches([])}
            />
          </Animated.ScrollView>
        ) : (
          <Animated.FlatList<DisplayResultRow>
            key={`search-${category}-${activeNumColumns}`}
            data={displayRows}
            numColumns={activeNumColumns}
            columnWrapperStyle={
              activeNumColumns > 1 ? styles.columnWrapper : undefined
            }
            keyExtractor={(item) => item.id}
            renderItem={renderResultItem}
            contentContainerStyle={styles.resultsContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            ListHeaderComponent={
              <View style={styles.resultsHeaderBlock}>
                <View style={styles.categoryWrapResults}>
                  {CATEGORIES.map((item) => {
                    const active = category === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => setCategory(item)}
                        style={({ pressed }) => [
                          styles.categoryChip,
                          active && styles.categoryChipActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryText,
                            active && styles.categoryTextActive,
                          ]}
                        >
                          {item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.resultsHeader}>
                  <View>
                    <Text style={styles.resultsTitle}>
                      {isDebouncing
                        ? "Finding your sound..."
                        : `${category} results`}
                    </Text>
                    <Text style={styles.resultsSubtitle}>
                      {isDebouncing
                        ? "Updating matches"
                        : `${results.length} ${
                            results.length === 1 ? "match" : "matches"
                          } for "${debouncedQuery}"`}
                    </Text>
                  </View>

                  {(isDebouncing || isFirstPageLoading) && (
                    <ActivityIndicator
                      color={Theme.colors.primary}
                      size="small"
                    />
                  )}
                </View>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                {isFirstPageLoading ? (
                  <>
                    <ActivityIndicator
                      size="large"
                      color={Theme.colors.primary}
                    />
                    <Text style={styles.emptyTitle}>
                      Loading {category.toLowerCase()}...
                    </Text>
                    <Text style={styles.emptyDescription}>
                      Please wait while we find your results.
                    </Text>
                  </>
                ) : (
                  <>
                    <View style={styles.emptyIcon}>
                      <Search size={26} color={Theme.colors.primary} />
                    </View>
                    <Text style={styles.emptyTitle}>No results found</Text>
                    <Text style={styles.emptyDescription}>
                      We couldn't find {category.toLowerCase()} for "
                      {debouncedQuery}". Try another search.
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
                  </>
                )}
              </View>
            }
            ListFooterComponent={
              isFetchingNextPage ? (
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
          gap: 12,
        },

        headerTopRow: {
          flexDirection: isLargeScreen ? "row" : "column",
          alignItems: isLargeScreen ? "flex-end" : "stretch",
          justifyContent: "space-between",
          gap: isLargeScreen ? 24 : 14,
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

        categoryWrapDiscovery: {
          paddingHorizontal: isLargeScreen ? 16 : 10,
          paddingTop: 2,
          paddingBottom: 6,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        resultsHeaderBlock: {
          gap: 10,
        },

        categoryWrapResults: {
          paddingTop: 2,
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
        },

        categoryChip: {
          paddingHorizontal: 15,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        categoryChipActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        categoryText: {
          fontSize: 13,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.8),
        },

        categoryTextActive: {
          color: Theme.colors.background,
          fontWeight: "700",
        },

        // Results
        resultsContent: {
          paddingHorizontal: isLargeScreen ? 16 : 10,
          paddingBottom: 120,
          gap: 8,
        },

        columnWrapper: {
          gap: 8,
        },

        resultsHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: 6,
        },

        resultsTitle: {
          fontSize: 17,
          fontWeight: "800",
          color: Theme.colors.text,
        },

        resultsSubtitle: {
          fontSize: 12,
          color: withOpacity(Theme.colors.text, 0.6),
          marginTop: 2,
        },

        resultCell: {
          flex: 1,
        },

        collectionGroupRow: {
          flexDirection: "row",
          gap: 8,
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
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        collectionBadge: {
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
        },

        collectionBadgeText: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 0.8,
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
