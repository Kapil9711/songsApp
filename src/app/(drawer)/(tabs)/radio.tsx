import { Container } from "@/components/container";
import NowPlayingBackground from "@/components/nowPlayingBackground";
import { FadeTop } from "@/components/topFade";
import { SafeSide } from "@/hooks/useInsetStyle";
import {
  HOME_LARGE_BREAKPOINT,
} from "@/screens/home/index/components/HomeHeroSection";
import { MemoizedHomeRadioGrid } from "@/screens/home/index/components/HomeRadioGrid";
import { useTheme } from "@/themes/theme.context";
import { useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

export default function RadioScreen() {
  const { Theme } = useTheme();
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= HOME_LARGE_BREAKPOINT;

  const insetStyles = useMemo(
    () => ({ ...SafeSide, left: false, right: false }),
    [],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: Theme.colors.background,
        },
        maxContainer: {
          maxWidth: isLargeScreen ? 1280 : "100%",
        },
        scrollContent: {
          paddingTop: 14,
          paddingBottom: 120,
        },
      }),
    [Theme.colors.background, isLargeScreen],
  );

  return (
    <View style={styles.container}>
      <FadeTop />
      <NowPlayingBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Container style={styles.maxContainer} insetStyle={insetStyles}>
          <MemoizedHomeRadioGrid />
        </Container>
      </ScrollView>
    </View>
  );
}
