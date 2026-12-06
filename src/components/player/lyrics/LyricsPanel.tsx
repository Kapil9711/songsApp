import { withOpacity } from "@/screens/auth";
import { useTheme } from "@/themes/theme.context";
import { LinearGradient } from "expo-linear-gradient";
import { MicVocal, Radio, RefreshCw, Sparkles } from "lucide-react-native";
import { type ComponentRef, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  findActiveLyricIndex,
  type LyricsResult,
  type LyricsStatus,
} from "./lyrics.service";

type LyricsPanelProps = {
  status: LyricsStatus;
  result: LyricsResult | null;
  positionSeconds: number;
  isLiveRadio: boolean;
  trackTitle?: string;
  trackArtist?: string;
  onSeekLine?: (timeSeconds: number) => void;
  onRetry?: () => void;
};

/**
 * Modern glass-styled lyrics view featuring edge-faded scrolling,
 * highlighted active LRC lines with a left accent indicator, tap-to-seek,
 * and plain-text / empty / error states.
 */
export function LyricsPanel({
  status,
  result,
  positionSeconds,
  isLiveRadio,
  trackTitle,
  trackArtist,
  onSeekLine,
  onRetry,
}: LyricsPanelProps) {
  const { Theme } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const lineOffsetsRef = useRef<Record<number, number>>({});
  const [containerHeight, setContainerHeight] = useState(0);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncedLines = result?.syncedLines ?? [];
  const hasSynced = syncedLines.length > 0;

  const activeIndex = useMemo(
    () => (hasSynced ? findActiveLyricIndex(syncedLines, positionSeconds) : -1),
    [hasSynced, syncedLines, positionSeconds],
  );

  // Reset stored line offsets when the track/lyrics change
  useEffect(() => {
    lineOffsetsRef.current = {};
    setAutoScrollEnabled(true);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [result, trackTitle, trackArtist]);

  // Smoothly position the active lyric line in the upper-middle focal zone
  useEffect(() => {
    if (!hasSynced || !autoScrollEnabled || activeIndex < 0) return;
    const y = lineOffsetsRef.current[activeIndex];
    if (typeof y !== "number") return;

    const targetY = Math.max(0, y - containerHeight * 0.34);
    scrollRef.current?.scrollTo({ y: targetY, animated: true });
  }, [activeIndex, autoScrollEnabled, containerHeight, hasSynced]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const handleUserScrollBegin = () => {
    if (!hasSynced) return;
    setAutoScrollEnabled(false);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setAutoScrollEnabled(true);
    }, 4500);
  };

  const handleResyncPress = () => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    setAutoScrollEnabled(true);
    if (activeIndex >= 0) {
      const y = lineOffsetsRef.current[activeIndex];
      if (typeof y === "number") {
        scrollRef.current?.scrollTo({
          y: Math.max(0, y - containerHeight * 0.34),
          animated: true,
        });
      }
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          flex: 1,
          minHeight: 240,
          borderRadius: 28,
          overflow: "hidden",
          backgroundColor: withOpacity(Theme.colors.text, 0.06),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
        },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          paddingHorizontal: 18,
          paddingTop: 16,
          paddingBottom: 12,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: withOpacity(Theme.colors.text, 0.1),
          backgroundColor: withOpacity(Theme.colors.text, 0.03),
        },
        headerLeft: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        },
        headerIconWrap: {
          width: 34,
          height: 34,
          borderRadius: 11,
          backgroundColor: withOpacity(Theme.colors.primary, 0.15),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
          alignItems: "center",
          justifyContent: "center",
        },
        headerTextWrap: {
          flex: 1,
          gap: 1,
        },
        title: {
          color: Theme.colors.text,
          fontSize: 15,
          fontWeight: "800",
          letterSpacing: -0.2,
        },
        subtitle: {
          color: withOpacity(Theme.colors.text, 0.58),
          fontSize: 11,
          fontWeight: "500",
        },
        badge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.3),
        },
        badgeResync: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },
        liveSyncDot: {
          width: 6,
          height: 6,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },
        badgeText: {
          fontSize: 10,
          fontWeight: "800",
          color: Theme.colors.primary,
          letterSpacing: 0.7,
        },
        badgeTextResync: {
          color: Theme.colors.background,
        },
        scrollWrap: {
          flex: 1,
          position: "relative",
        },
        scroll: {
          flex: 1,
        },
        scrollContent: {
          paddingHorizontal: 18,
          paddingTop: 22,
          paddingBottom: 110,
          gap: 10,
        },
        edgeFadeTop: {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 22,
          zIndex: 2,
        },
        edgeFadeBottom: {
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 36,
          zIndex: 2,
        },
        syncedLineBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          paddingVertical: 8,
          paddingHorizontal: 12,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: "transparent",
        },
        syncedLineActive: {
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
          borderColor: withOpacity(Theme.colors.primary, 0.26),
        },
        syncedLinePressed: {
          opacity: 0.78,
        },
        activeAccentBar: {
          width: 3,
          alignSelf: "stretch",
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
        },
        syncedText: {
          flex: 1,
          fontSize: 18,
          lineHeight: 26,
          fontWeight: "700",
          letterSpacing: -0.2,
          color: withOpacity(Theme.colors.text, 0.62),
        },
        syncedTextPast: {
          color: withOpacity(Theme.colors.text, 0.34),
          fontWeight: "600",
        },
        syncedTextActive: {
          fontSize: 22,
          lineHeight: 30,
          fontWeight: "800",
          letterSpacing: -0.35,
          color: Theme.colors.text,
        },
        plainText: {
          fontSize: 16,
          lineHeight: 27,
          fontWeight: "500",
          color: withOpacity(Theme.colors.text, 0.88),
        },
        footerHint: {
          paddingHorizontal: 18,
          paddingVertical: 9,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: withOpacity(Theme.colors.text, 0.08),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },
        footerHintText: {
          fontSize: 10,
          fontWeight: "600",
          color: withOpacity(Theme.colors.text, 0.45),
          letterSpacing: 0.3,
        },
        centerState: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 36,
          paddingHorizontal: 24,
          gap: 12,
        },
        stateHalo: {
          width: 58,
          height: 58,
          borderRadius: 29,
          backgroundColor: withOpacity(Theme.colors.primary, 0.12),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.24),
          alignItems: "center",
          justifyContent: "center",
        },
        stateTitle: {
          color: Theme.colors.text,
          fontSize: 16,
          fontWeight: "800",
          textAlign: "center",
          letterSpacing: -0.2,
        },
        stateSubtitle: {
          color: withOpacity(Theme.colors.text, 0.6),
          fontSize: 12,
          textAlign: "center",
          lineHeight: 18,
          maxWidth: 260,
        },
        retryBtn: {
          marginTop: 4,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 16,
          paddingVertical: 9,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.32),
        },
        retryText: {
          color: Theme.colors.primary,
          fontSize: 12,
          fontWeight: "700",
        },
      }),
    [Theme],
  );

  const fadeBg = withOpacity(Theme.colors.background, 0.72);
  const fadeTransparent = withOpacity(Theme.colors.background, 0);

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconWrap}>
            <MicVocal size={16} color={Theme.colors.primary} />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>Lyrics</Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {trackTitle
                ? `${trackTitle}${trackArtist ? ` · ${trackArtist}` : ""}`
                : "LRCLIB"}
            </Text>
          </View>
        </View>

        {hasSynced && !autoScrollEnabled ? (
          <Pressable
            onPress={handleResyncPress}
            style={[styles.badge, styles.badgeResync]}
            accessibilityRole="button"
            accessibilityLabel="Re-sync lyrics"
          >
            <Sparkles size={11} color={Theme.colors.background} />
            <Text style={[styles.badgeText, styles.badgeTextResync]}>
              RE-SYNC
            </Text>
          </Pressable>
        ) : hasSynced ? (
          <View style={styles.badge}>
            <View style={styles.liveSyncDot} />
            <Text style={styles.badgeText}>SYNCED</Text>
          </View>
        ) : result?.plainLyrics ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>PLAIN</Text>
          </View>
        ) : null}
      </View>

      {/* Body */}
      {isLiveRadio ? (
        <View style={styles.centerState}>
          <View style={styles.stateHalo}>
            <Radio size={26} color={Theme.colors.primary} />
          </View>
          <Text style={styles.stateTitle}>Live FM Broadcast</Text>
          <Text style={styles.stateSubtitle}>
            Lyrics are not available while streaming live radio.
          </Text>
        </View>
      ) : status === "loading" || status === "idle" ? (
        <View style={styles.centerState}>
          <View style={styles.stateHalo}>
            <ActivityIndicator size="small" color={Theme.colors.primary} />
          </View>
          <Text style={styles.stateTitle}>Finding Lyrics</Text>
          <Text style={styles.stateSubtitle}>
            Matching track metadata with LRCLIB...
          </Text>
        </View>
      ) : status === "instrumental" ? (
        <View style={styles.centerState}>
          <View style={styles.stateHalo}>
            <Sparkles size={24} color={Theme.colors.primary} />
          </View>
          <Text style={styles.stateTitle}>Instrumental Track</Text>
          <Text style={styles.stateSubtitle}>
            Sit back and enjoy the music — no vocals on this track.
          </Text>
        </View>
      ) : status === "error" ? (
        <View style={styles.centerState}>
          <View style={styles.stateHalo}>
            <MicVocal size={24} color={Theme.colors.primary} />
          </View>
          <Text style={styles.stateTitle}>Couldn&apos;t load lyrics</Text>
          <Text style={styles.stateSubtitle}>
            {result?.errorMessage ?? "Please check your connection and retry."}
          </Text>
          {onRetry ? (
            <Pressable
              onPress={onRetry}
              style={styles.retryBtn}
              accessibilityRole="button"
              accessibilityLabel="Retry loading lyrics"
            >
              <RefreshCw size={14} color={Theme.colors.primary} />
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : status === "not_found" || (!hasSynced && !result?.plainLyrics) ? (
        <View style={styles.centerState}>
          <View style={styles.stateHalo}>
            <MicVocal size={24} color={withOpacity(Theme.colors.text, 0.55)} />
          </View>
          <Text style={styles.stateTitle}>No lyrics found</Text>
          <Text style={styles.stateSubtitle}>
            We couldn&apos;t find lyrics for this track on LRCLIB yet.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.scrollWrap}>
            <LinearGradient
              colors={[fadeBg, fadeTransparent]}
              style={styles.edgeFadeTop}
              pointerEvents="none"
            />

            <ScrollView
              ref={scrollRef}
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              onLayout={(event) => {
                setContainerHeight(event.nativeEvent.layout.height);
              }}
              onScrollBeginDrag={handleUserScrollBegin}
            >
              {hasSynced ? (
                syncedLines.map((line, index) => {
                  const isActive = index === activeIndex;
                  const isPast = activeIndex >= 0 && index < activeIndex;
                  return (
                    <Pressable
                      key={`${line.timeSeconds}-${index}`}
                      onLayout={(event) => {
                        lineOffsetsRef.current[index] =
                          event.nativeEvent.layout.y;
                      }}
                      onPress={() => onSeekLine?.(line.timeSeconds)}
                      style={({ pressed }) => [
                        styles.syncedLineBtn,
                        isActive && styles.syncedLineActive,
                        pressed && styles.syncedLinePressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Jump to ${line.text}`}
                    >
                      {isActive ? <View style={styles.activeAccentBar} /> : null}
                      <Text
                        style={[
                          styles.syncedText,
                          isPast && styles.syncedTextPast,
                          isActive && styles.syncedTextActive,
                        ]}
                      >
                        {line.text}
                      </Text>
                    </Pressable>
                  );
                })
              ) : (
                <Text style={styles.plainText} selectable>
                  {result?.plainLyrics}
                </Text>
              )}
            </ScrollView>

            <LinearGradient
              colors={[fadeTransparent, fadeBg]}
              style={styles.edgeFadeBottom}
              pointerEvents="none"
            />
          </View>

          {hasSynced ? (
            <View style={styles.footerHint}>
              <Text style={styles.footerHintText}>
                Tap any line to seek
              </Text>
              <Text style={styles.footerHintText}>LRCLIB</Text>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
