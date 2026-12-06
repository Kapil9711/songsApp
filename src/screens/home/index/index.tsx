import { Container } from "@/components/container";
import Loading from "@/components/loading";
import NowPlayingBackground from "@/components/nowPlayingBackground";
import { FadeTop } from "@/components/topFade";
import { SafeSide } from "@/hooks/useInsetStyle";
import { useTrendingSongsQuery } from "@/shared/api/api.queries";
import { useTheme } from "@/themes/theme.context";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import {
  HOME_CATEGORIES,
  MemoizedHomeFilterBar,
} from "./components/HomeFilterBar";
import {
  HOME_LARGE_BREAKPOINT,
  MemoizedHomeHeroSection,
} from "./components/HomeHeroSection";
import { MemoizedLocalRadioShowcase } from "./components/HomeRadioGrid";
import { MemoizedShowHorizontalPlaylist } from "./components/showHorizontalPlaylist";
import { MemoizedShowTrendingSongs } from "./components/showTrendingSong";

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;
  const styles = useStyles(isLargeScreen);
  const { data: trendingData, isLoading } = useTrendingSongsQuery();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const insetStyles = useMemo(
    () => ({ ...SafeSide, left: false, right: false }),
    [],
  );

  const heroTracks = useMemo(() => {
    const hindi = trendingData?.hindi ?? [];
    const punjabi = trendingData?.punjabi ?? [];
    const haryanvi = trendingData?.haryanvi ?? [];
    return [...hindi, ...punjabi, ...haryanvi];
  }, [trendingData]);

  const visiblePlaylists = useMemo(() => {
    const playlistCategories = HOME_CATEGORIES.filter((c) => c.query);
    if (selectedCategory === "all") {
      return playlistCategories;
    }
    return playlistCategories.filter((c) => c.id === selectedCategory);
  }, [selectedCategory]);

  return (
    <View style={styles.container}>
      <FadeTop />
      <NowPlayingBackground />
      <Loading loading={isLoading} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Container style={styles.maxContainer} insetStyle={insetStyles}>
          <View style={styles.feed}>
            <MemoizedHomeHeroSection
              tracks={heroTracks}
              middleSlot={
                <MemoizedLocalRadioShowcase
                  featuredOnly
                  onOpenRadioTab={() =>
                    router.push("/(drawer)/(tabs)/radio" as any)
                  }
                />
              }
            />

            <MemoizedHomeFilterBar
              selectedId={selectedCategory}
              onSelect={setSelectedCategory}
            />

            {selectedCategory === "all" ? <MemoizedShowTrendingSongs /> : null}

            <View style={styles.playlistStack}>
              {visiblePlaylists.map((category) => (
                <MemoizedShowHorizontalPlaylist
                  key={category.id}
                  query={category.query!}
                  title={category.title!}
                  subTitle={category.subTitle!}
                  variant={category.variant}
                  defaultExpanded={selectedCategory !== "all"}
                />
              ))}
            </View>
          </View>
        </Container>
      </ScrollView>
    </View>
  );
}

const useStyles = (isLargeScreen: boolean) => {
  const { Theme } = useTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          position: "relative",
          backgroundColor: Theme.colors.background,
        },

        maxContainer: {
          maxWidth: isLargeScreen ? 1280 : "100%",
        },

        scrollContent: {
          paddingBottom: 120,
        },

        feed: {
          gap: isLargeScreen ? 24 : 18,
        },

        playlistStack: {
          gap: isLargeScreen ? 26 : 18,
        },
      }),
    [Theme, isLargeScreen],
  );
};
