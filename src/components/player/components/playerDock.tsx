import { heritageFmCover } from "@/assets";
import { SongSmallCard } from "@/components/songs/songSmalCard";
import { withOpacity } from "@/screens/auth";
import { playerSyncService } from "@/screens/connections/player-sync.service";
import { useGetUserByIdQuery } from "@/shared/api/api.queries";
import { useAuthStore } from "@/store/auth.store";
import { usePlayerProgressStore } from "@/store/player.progress.store";
import { usePlayerStore } from "@/store/player.store";
import { useTheme } from "@/themes/theme.context";
import { convertPlayerListToNormalSongList } from "@/utils/convertSongListToPlayerList";
import {
  convertPlayerSongToSocket,
  handleSongPlay,
} from "@/utils/handleSongPlay";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { LinearGradient } from "expo-linear-gradient";
import {
  ChevronDown,
  Headphones,
  ListMusic,
  MicVocal,
  Pause,
  Play,
  Radio,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { moderateScale } from "react-native-fluid-styles";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { PlayerService } from "../player.service";
import { LyricsPanel } from "../lyrics/LyricsPanel";
import {
  fetchTrackLyrics,
  type LyricsResult,
  type LyricsStatus,
} from "../lyrics/lyrics.service";

const PLAYER_LARGE_BREAKPOINT = 768;

type SongItem = {
  id?: string | number;
  mediaId?: string | number;
  name?: string;
  title?: string;
  artist?: string;
  image?: Array<{ url?: string }> | string;
  artworkUrl?: string;
  url?: string;
  isLive?: boolean;
  [key: string]: any;
};

type PlayerDockProps = {
  songListForPlayer?: SongItem[];
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function getSongImage(song?: SongItem): string | undefined {
  if (!song) return undefined;
  if (typeof song.image === "string") {
    return song.image;
  }
  return song.image?.[2]?.url ?? song.image?.[0]?.url ?? song.artworkUrl;
}

function isLiveMedia(song?: SongItem | null): boolean {
  if (!song) return false;
  return (
    Boolean(song.isLive) ||
    String(song.mediaId ?? song.id ?? "").startsWith("live-")
  );
}

export default function PlayerDock({
  songListForPlayer: suppliedSongList,
}: PlayerDockProps) {
  const { Theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const isLargeScreen = windowWidth >= PLAYER_LARGE_BREAKPOINT;

  const [expanded, setExpanded] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const [queueVisible, setQueueVisible] = useState(false);
  const [lyricsVisible, setLyricsVisible] = useState(false);
  const [lyricsStatus, setLyricsStatus] = useState<LyricsStatus>("idle");
  const [lyricsResult, setLyricsResult] = useState<LyricsResult | null>(null);
  const [lyricsRetryNonce, setLyricsRetryNonce] = useState(0);
  const lastLyricsRetryNonceRef = useRef(0);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const activeTrack = usePlayerStore((state) => state.activeTrack);
  const storedQueue = usePlayerStore((state) => state.queue);

  const activeMediaId = usePlayerStore((state) => state.activeTrack?.mediaId);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const isShuffled = usePlayerStore((state) => state.isShuffled);
  const repeatMode = usePlayerStore((state) => state.repeatMode);

  const position = usePlayerProgressStore((state) => state.position);
  const duration = usePlayerProgressStore((state) => state.duration);

  const songListForPlayer = useMemo(() => {
    const source = (suppliedSongList ?? storedQueue ?? []) as SongItem[];
    return convertPlayerListToNormalSongList(source);
  }, [suppliedSongList, storedQueue]);

  const isLiveRadio = isLiveMedia(activeTrack as SongItem | null);

  useEffect(() => {
    if (!seeking) {
      setSeekValue(position);
    }
  }, [position, seeking]);

  const lyricsTrackTitle =
    (activeTrack as SongItem | null)?.title ??
    (activeTrack as SongItem | null)?.name ??
    "";
  const lyricsTrackArtist = (activeTrack as SongItem | null)?.artist ?? "";
  const lyricsTrackAlbum = (activeTrack as SongItem | null)?.album ?? "";
  const lyricsTrackDuration =
    duration > 0
      ? duration
      : Number((activeTrack as SongItem | null)?.duration) || undefined;

  useEffect(() => {
    if (!activeTrack || isLiveRadio || !lyricsTrackTitle) {
      setLyricsStatus("idle");
      setLyricsResult(null);
      return;
    }

    const isManualRetry = lyricsRetryNonce !== lastLyricsRetryNonceRef.current;
    lastLyricsRetryNonceRef.current = lyricsRetryNonce;

    const controller = new AbortController();
    setLyricsStatus("loading");

    fetchTrackLyrics(
      {
        title: lyricsTrackTitle,
        artist: lyricsTrackArtist,
        album: lyricsTrackAlbum,
        durationSeconds: lyricsTrackDuration,
      },
      {
        signal: controller.signal,
        skipCache: isManualRetry,
      },
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        setLyricsResult(res);
        setLyricsStatus(res.status);
      })
      .catch((error: any) => {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        setLyricsStatus("error");
      });

    return () => {
      controller.abort();
    };
  }, [
    activeTrack,
    activeMediaId,
    isLiveRadio,
    lyricsTrackTitle,
    lyricsTrackArtist,
    lyricsTrackAlbum,
    lyricsRetryNonce,
  ]);

  const openPlayer = useCallback(() => {
    setExpanded(true);
    slideAnim.setValue(0);
    backdropAnim.setValue(0);

    requestAnimationFrame(() => {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [backdropAnim, slideAnim]);

  const closePlayer = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 190,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 170,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setExpanded(false);
      }
    });
  }, [backdropAnim, slideAnim]);

  const seek = useCallback(async (value: number) => {
    setSeeking(false);
    setSeekValue(value);
    const activTrack = usePlayerStore.getState().activeTrack;
    try {
      await PlayerService.seekTo(value);
      await playerSyncService.emit(
        convertPlayerSongToSocket(activTrack, true, value, "seek"),
      );
    } catch (error) {
      console.error("Failed to seek:", error);
    }
  }, []);

  const handleTogglePlay = useCallback(async () => {
    try {
      const activTrack = usePlayerStore.getState().activeTrack;
      const currentPlaying = usePlayerStore.getState().isPlaying;
      const currentPos = usePlayerProgressStore.getState().position;
      await PlayerService.togglePlay();
      await playerSyncService.emit(
        convertPlayerSongToSocket(
          activTrack,
          !currentPlaying,
          currentPos,
          "play-pause",
        ),
      );
    } catch (error) {
      console.error("Failed to toggle playback:", error);
    }
  }, []);

  const handlePrevious = useCallback(async () => {
    try {
      await PlayerService.previous();
    } catch (error) {
      console.error("Failed to play previous track:", error);
    }
  }, []);

  const handleNext = useCallback(async () => {
    try {
      await PlayerService.next();
    } catch (error) {
      console.error("Failed to play next track:", error);
    }
  }, []);

  const handleShuffle = useCallback(async () => {
    try {
      await PlayerService.toggleShuffle();
    } catch (error) {
      console.error("Failed to toggle shuffle:", error);
    }
  }, []);

  const handleRepeat = useCallback(async () => {
    try {
      await PlayerService.toggleRepeat();
    } catch (error) {
      console.error("Failed to toggle repeat:", error);
    }
  }, []);

  const handleQueueSongPress = useCallback(
    (index: number) => {
      void handleSongPlay(index, songListForPlayer, true);
    },
    [songListForPlayer],
  );

  useEffect(() => {
    if (activeTrack) {
      playerSyncService.emit(
        convertPlayerSongToSocket(activeTrack, true, 0, "initial"),
      );
    }
  }, [activeTrack]);

  const styles = useStyles(isLargeScreen, windowWidth, windowHeight);

  const track: any = activeTrack as SongItem | null;
  const artwork = getSongImage(track);
  const max = Math.max(duration, 1);
  const currentPosition = Math.min(
    Math.max(0, seeking ? seekValue : position),
    max,
  );
  const progress = isLiveRadio
    ? 1
    : duration > 0
      ? Math.min(position / duration, 1)
      : 0;

  const resolvedActiveIndex = songListForPlayer.findIndex(
    (item: any) => item.id === activeMediaId || item.mediaId === activeMediaId,
  );
  const upcomingCount = Math.max(
    songListForPlayer.length - Math.max(resolvedActiveIndex, 0) - 1,
    0,
  );

  const topInset = Math.max(insets.top, moderateScale(10));
  const bottomInset = Math.max(insets.bottom, moderateScale(10));

  const RenderItem = useCallback(
    ({ item, index }: { item: SongItem; index: number }) => {
      const hideActionButtons = isLiveRadio || isLiveMedia(item);

      return (
        <View style={styles.songCardWrap}>
          <SongSmallCard
            isShowButton={!hideActionButtons}
            isActive={activeMediaId === item.id}
            title={item.name ?? item.title ?? "Unknown track"}
            image={getSongImage(item) as any}
            number={index + 1}
            song={item}
            onPress={() => handleQueueSongPress(index)}
          />
        </View>
      );
    },
    [activeMediaId, handleQueueSongPress, isLiveRadio, styles.songCardWrap],
  );

  if (!activeTrack || !track) {
    return null;
  }

  return (
    <View style={styles.root} pointerEvents="box-none">
      {/* Compact mini-player */}
      <Pressable
        onPress={openPlayer}
        style={styles.miniCard}
        accessibilityRole="button"
        accessibilityLabel="Open full-screen player and queue"
      >
        <View style={styles.miniProgress}>
          <View
            style={[
              styles.miniProgressFill,
              {
                width: `${progress * 100}%`,
                backgroundColor: isLiveRadio ? "#EF4444" : Theme.colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.miniRow}>
          {artwork ? (
            <Image source={{ uri: artwork }} style={styles.miniArtwork} />
          ) : isLiveRadio ? (
            <Image source={heritageFmCover} style={styles.miniArtwork} />
          ) : (
            <View style={[styles.miniArtwork, styles.artworkPlaceholder]}>
              <Ionicons
                name="musical-notes"
                size={moderateScale(20)}
                color={Theme.colors.neutral400}
              />
            </View>
          )}

          <View style={styles.miniTrackInfo}>
            <Text numberOfLines={1} style={styles.miniTitle}>
              {track.title ?? track.name ?? "Unknown track"}
            </Text>
            <Text numberOfLines={1} style={styles.miniArtist}>
              {isLiveRadio
                ? `LIVE · ${track.artist ?? "Akashvani"}`
                : (track.artist ?? "Unknown artist")}
            </Text>
          </View>

          {!isLiveRadio ? (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                void handlePrevious();
              }}
              style={styles.miniButton}
              hitSlop={5}
              accessibilityRole="button"
              accessibilityLabel="Previous track"
            >
              <Ionicons
                name="play-skip-back"
                size={moderateScale(18)}
                color={Theme.colors.text}
              />
            </Pressable>
          ) : null}

          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              void handleTogglePlay();
            }}
            style={styles.miniPlay}
            hitSlop={5}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? "Pause" : "Play"}
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={moderateScale(20)}
              color={Theme.colors.background}
            />
          </Pressable>

          {!isLiveRadio ? (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                void handleNext();
              }}
              style={styles.miniButton}
              hitSlop={5}
              accessibilityRole="button"
              accessibilityLabel="Next track"
            >
              <Ionicons
                name="play-skip-forward"
                size={moderateScale(18)}
                color={Theme.colors.text}
              />
            </Pressable>
          ) : null}
        </View>
      </Pressable>

      {/* Full-screen Glass Studio Player Modal */}
      <Modal
        visible={expanded}
        animationType="none"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={closePlayer}
      >
        <View style={styles.modal}>
          <StatusBar barStyle="light-content" />

          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: Theme.colors.background,
                opacity: backdropAnim,
              },
            ]}
          />

          {/* Blurred Artwork Backdrop + Scrim */}
          {artwork || isLiveRadio ? (
            <Image
              source={artwork ? { uri: artwork } : heritageFmCover}
              blurRadius={65}
              style={styles.backdropArtwork}
              resizeMode="cover"
            />
          ) : null}

          <LinearGradient
            colors={[
              withOpacity(Theme.colors.background, 0.5),
              withOpacity(Theme.colors.background, 0.85),
              Theme.colors.background,
            ]}
            locations={[0, 0.52, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <SafeAreaView style={{ flex: 1 }} edges={["left", "right"]}>
            <Animated.View
              style={[
                styles.screen,
                {
                  paddingTop: topInset,
                  paddingBottom: bottomInset,
                  opacity: slideAnim,
                  transform: [
                    {
                      translateY: slideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [Math.min(windowHeight * 0.14, 100), 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              {/* Top Bar */}
              <View style={styles.topBar}>
                <Pressable
                  onPress={closePlayer}
                  style={({ pressed }) => [
                    styles.topIconPill,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Close player"
                >
                  <ChevronDown size={20} color={Theme.colors.text} />
                </Pressable>

                <View style={styles.topCenterPill}>
                  {isLiveRadio ? <View style={styles.liveDot} /> : null}
                  <Text style={styles.topCenterText}>
                    {isLiveRadio ? "LIVE BROADCAST" : "NOW PLAYING"}
                  </Text>
                </View>

                {!isLargeScreen ? (
                  <View style={styles.topRightActions}>
                    <Pressable
                      onPress={() => {
                        setLyricsVisible((visible) => {
                          const next = !visible;
                          if (next) setQueueVisible(false);
                          return next;
                        });
                      }}
                      style={({ pressed }) => [
                        styles.topIconPill,
                        lyricsVisible && styles.topIconPillActive,
                        pressed && styles.pressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={
                        lyricsVisible ? "Hide lyrics" : "Show lyrics"
                      }
                    >
                      <MicVocal
                        size={18}
                        color={
                          lyricsVisible
                            ? Theme.colors.background
                            : Theme.colors.text
                        }
                      />
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setQueueVisible((visible) => {
                          const next = !visible;
                          if (next) setLyricsVisible(false);
                          return next;
                        });
                      }}
                      style={({ pressed }) => [
                        styles.topIconPill,
                        queueVisible && styles.topIconPillActive,
                        pressed && styles.pressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={
                        queueVisible ? "Hide queue" : "Show queue"
                      }
                    >
                      <ListMusic
                        size={18}
                        color={
                          queueVisible
                            ? Theme.colors.background
                            : Theme.colors.text
                        }
                      />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.topSpacer} />
                )}
              </View>

              {/* Main Workspace */}
              <View style={styles.workspace}>
                {/* Left / Main Glass Studio Card */}
                {isLargeScreen || (!queueVisible && !lyricsVisible) ? (
                  <ScrollView
                    style={styles.playerScroll}
                    contentContainerStyle={styles.playerColumn}
                    showsVerticalScrollIndicator={false}
                  >
                    <View style={styles.studioCard}>
                      {/* Artwork */}
                      <View style={styles.artworkStage}>
                        {artwork ? (
                          <Image
                            source={{ uri: artwork }}
                            style={styles.largeArtwork}
                            resizeMode="cover"
                          />
                        ) : isLiveRadio ? (
                          <Image
                            source={heritageFmCover}
                            style={styles.largeArtwork}
                            resizeMode="cover"
                          />
                        ) : (
                          <View
                            style={[
                              styles.largeArtwork,
                              styles.artworkPlaceholder,
                            ]}
                          >
                            <Radio size={56} color={Theme.colors.primary} />
                          </View>
                        )}
                      </View>

                      {/* Track Info */}
                      <View style={styles.trackHeader}>
                        <View style={styles.trackInfo}>
                          <Text numberOfLines={2} style={styles.trackTitle}>
                            {track.title ?? track.name ?? "Unknown track"}
                          </Text>
                          <Text numberOfLines={1} style={styles.trackArtist}>
                            {track.artist ?? "Unknown artist"}
                          </Text>
                        </View>

                        {isLiveRadio ? (
                          <View style={styles.liveBadge}>
                            <View style={styles.liveDotWhite} />
                            <Text style={styles.liveBadgeText}>LIVE</Text>
                          </View>
                        ) : null}
                      </View>

                      {/* Seek Bar or Live Banner */}
                      {isLiveRadio ? (
                        <View style={styles.liveStreamBanner}>
                          <Radio size={15} color="#EF4444" />
                          <Text style={styles.liveStreamText}>
                            Streaming live FM in real time
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.progressBlock}>
                          <Slider
                            style={styles.slider}
                            minimumValue={0}
                            maximumValue={max}
                            value={currentPosition}
                            minimumTrackTintColor={Theme.colors.primary}
                            maximumTrackTintColor={withOpacity(
                              Theme.colors.text,
                              0.18,
                            )}
                            thumbTintColor={Theme.colors.primary}
                            disabled={duration <= 0}
                            onSlidingStart={() => {
                              setSeeking(true);
                              setSeekValue(position);
                            }}
                            onValueChange={setSeekValue}
                            onSlidingComplete={seek}
                          />

                          <View style={styles.timeRow}>
                            <Text style={styles.time}>
                              {formatTime(currentPosition)}
                            </Text>
                            <Text style={styles.time}>
                              {formatTime(duration)}
                            </Text>
                          </View>
                        </View>
                      )}

                      {/* Transport Controls */}
                      <View style={styles.controls}>
                        <Pressable
                          disabled={isLiveRadio}
                          onPress={handleShuffle}
                          style={({ pressed }) => [
                            styles.controlButton,
                            isLiveRadio && styles.controlDisabled,
                            pressed && !isLiveRadio && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={
                            isShuffled ? "Disable shuffle" : "Enable shuffle"
                          }
                        >
                          <Shuffle
                            size={19}
                            color={
                              isShuffled
                                ? Theme.colors.primary
                                : Theme.colors.text
                            }
                          />
                        </Pressable>

                        <Pressable
                          disabled={isLiveRadio}
                          onPress={handlePrevious}
                          style={({ pressed }) => [
                            styles.controlButton,
                            isLiveRadio && styles.controlDisabled,
                            pressed && !isLiveRadio && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel="Previous track"
                        >
                          <SkipBack
                            size={22}
                            color={Theme.colors.text}
                            fill={Theme.colors.text}
                          />
                        </Pressable>

                        <Pressable
                          onPress={handleTogglePlay}
                          style={({ pressed }) => [
                            styles.playButton,
                            pressed && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={isPlaying ? "Pause" : "Play"}
                        >
                          {isPlaying ? (
                            <Pause
                              size={24}
                              color={Theme.colors.background}
                              fill={Theme.colors.background}
                            />
                          ) : (
                            <Play
                              size={24}
                              color={Theme.colors.background}
                              fill={Theme.colors.background}
                            />
                          )}
                        </Pressable>

                        <Pressable
                          disabled={isLiveRadio}
                          onPress={handleNext}
                          style={({ pressed }) => [
                            styles.controlButton,
                            isLiveRadio && styles.controlDisabled,
                            pressed && !isLiveRadio && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel="Next track"
                        >
                          <SkipForward
                            size={22}
                            color={Theme.colors.text}
                            fill={Theme.colors.text}
                          />
                        </Pressable>

                        <Pressable
                          disabled={isLiveRadio}
                          onPress={handleRepeat}
                          style={({ pressed }) => [
                            styles.controlButton,
                            isLiveRadio && styles.controlDisabled,
                            pressed && !isLiveRadio && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Repeat ${repeatMode}`}
                        >
                          <View style={styles.repeatWrap}>
                            <Repeat
                              size={19}
                              color={
                                repeatMode !== "off"
                                  ? Theme.colors.primary
                                  : Theme.colors.text
                              }
                            />
                            {repeatMode === "track" ? (
                              <Text style={styles.repeatOne}>1</Text>
                            ) : null}
                          </View>
                        </Pressable>
                      </View>
                    </View>

                    {/* Live Listener Card (Mobile: below studio card) */}
                    {!isLargeScreen ? (
                      <View style={styles.mobileBottomRow}>
                        <PlayedBy />
                        <View style={styles.mobilePillActions}>
                          <Pressable
                            onPress={() => {
                              setQueueVisible(false);
                              setLyricsVisible(true);
                            }}
                            style={({ pressed }) => [
                              styles.upNextPillBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <MicVocal size={15} color={Theme.colors.primary} />
                            <Text style={styles.upNextPillText}>Lyrics</Text>
                          </Pressable>

                          <Pressable
                            onPress={() => {
                              setLyricsVisible(false);
                              setQueueVisible(true);
                            }}
                            style={({ pressed }) => [
                              styles.upNextPillBtn,
                              pressed && styles.pressed,
                            ]}
                          >
                            <ListMusic size={15} color={Theme.colors.primary} />
                            <Text style={styles.upNextPillText}>
                              {isLiveRadio
                                ? "Live Info"
                                : `Up Next (${upcomingCount})`}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : null}
                  </ScrollView>
                ) : null}

                {/* Mobile Lyrics Full-height View */}
                {!isLargeScreen && lyricsVisible ? (
                  <View style={styles.rightColumn}>
                    <LyricsPanel
                      status={lyricsStatus}
                      result={lyricsResult}
                      positionSeconds={currentPosition}
                      isLiveRadio={isLiveRadio}
                      trackTitle={track.title ?? track.name}
                      trackArtist={track.artist}
                      onSeekLine={(timeSeconds) => {
                        void seek(timeSeconds);
                      }}
                      onRetry={() => setLyricsRetryNonce((n) => n + 1)}
                    />
                  </View>
                ) : null}

                {/* Right Column (Large Screen: PlayedBy + Up Next / Lyrics) or Mobile Queue View */}
                {isLargeScreen || queueVisible ? (
                  <View style={styles.rightColumn}>
                    {isLargeScreen ? <PlayedBy /> : null}

                    {isLargeScreen ? (
                      <View style={styles.rightTabRow}>
                        <Pressable
                          onPress={() => setLyricsVisible(false)}
                          style={[
                            styles.rightTabBtn,
                            !lyricsVisible && styles.rightTabBtnActive,
                          ]}
                        >
                          <ListMusic
                            size={14}
                            color={
                              !lyricsVisible
                                ? Theme.colors.background
                                : Theme.colors.text
                            }
                          />
                          <Text
                            style={[
                              styles.rightTabText,
                              !lyricsVisible && styles.rightTabTextActive,
                            ]}
                          >
                            Up Next ({upcomingCount})
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => setLyricsVisible(true)}
                          style={[
                            styles.rightTabBtn,
                            lyricsVisible && styles.rightTabBtnActive,
                          ]}
                        >
                          <MicVocal
                            size={14}
                            color={
                              lyricsVisible
                                ? Theme.colors.background
                                : Theme.colors.text
                            }
                          />
                          <Text
                            style={[
                              styles.rightTabText,
                              lyricsVisible && styles.rightTabTextActive,
                            ]}
                          >
                            Lyrics
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}

                    {isLargeScreen && lyricsVisible ? (
                      <LyricsPanel
                        status={lyricsStatus}
                        result={lyricsResult}
                        positionSeconds={currentPosition}
                        isLiveRadio={isLiveRadio}
                        trackTitle={track.title ?? track.name}
                        trackArtist={track.artist}
                        onSeekLine={(timeSeconds) => {
                          void seek(timeSeconds);
                        }}
                        onRetry={() => setLyricsRetryNonce((n) => n + 1)}
                      />
                    ) : (
                      <View style={styles.queueCard}>
                      <View style={styles.queueHeader}>
                        <View>
                          <Text style={styles.queueTitle}>Up Next</Text>
                          <Text style={styles.queueSubtitle}>
                            {isLiveRadio
                              ? "Live FM stream"
                              : `${upcomingCount} upcoming ${
                                  upcomingCount === 1 ? "track" : "tracks"
                                }`}
                          </Text>
                        </View>

                        <View style={styles.queueCountPill}>
                          <Text style={styles.queueCountText}>
                            {songListForPlayer.length}
                          </Text>
                        </View>
                      </View>

                      <FlatList
                        data={songListForPlayer}
                        renderItem={RenderItem}
                        keyExtractor={(item, index) =>
                          String(item.id ?? item.mediaId ?? item.url ?? index)
                        }
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.queueListContent}
                        initialNumToRender={8}
                        maxToRenderPerBatch={8}
                        windowSize={5}
                        removeClippedSubviews
                        ListEmptyComponent={
                          <Text style={styles.emptyQueue}>
                            Your queue is empty.
                          </Text>
                        }
                      />
                    </View>
                    )}
                  </View>
                ) : null}
              </View>
            </Animated.View>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = (
  isLargeScreen: boolean,
  windowWidth: number,
  windowHeight: number,
) => {
  const { Theme } = useTheme();

  const artworkSize = isLargeScreen
    ? Math.min(windowWidth * 0.25, windowHeight * 0.34, 270)
    : Math.min(windowWidth - 76, windowHeight * 0.33, 275);

  return useMemo(
    () =>
      StyleSheet.create({
        root: {
          position: "relative",
        },

        miniCard: {
          overflow: "hidden",
          marginBottom: moderateScale(4),
          backgroundColor: Theme.colors.background,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: Theme.colors.neutral300,
        },

        miniProgress: {
          height: moderateScale(2),
          width: "100%",
        },

        miniProgressFill: {
          height: "100%",
          backgroundColor: Theme.colors.primary,
        },

        miniRow: {
          minHeight: moderateScale(64),
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: moderateScale(14),
          paddingVertical: moderateScale(7),
          gap: moderateScale(8),
        },

        miniArtwork: {
          width: moderateScale(45),
          height: moderateScale(45),
          borderRadius: moderateScale(9),
          backgroundColor: Theme.colors.neutral200,
        },

        miniTrackInfo: {
          flex: 1,
          gap: moderateScale(3),
        },

        miniTitle: {
          color: Theme.colors.text,
          fontSize: moderateScale(12),
          fontWeight: "700",
        },

        miniArtist: {
          color: Theme.colors.neutral600,
          fontSize: moderateScale(10),
        },

        miniButton: {
          width: moderateScale(36),
          height: moderateScale(42),
          alignItems: "center",
          justifyContent: "center",
        },

        miniPlay: {
          width: moderateScale(40),
          height: moderateScale(40),
          borderRadius: moderateScale(20),
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        modal: {
          flex: 1,
          backgroundColor: Theme.colors.background,
        },

        backdropArtwork: {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.45,
        },

        screen: {
          flex: 1,
          paddingHorizontal: isLargeScreen ? 28 : 16,
          maxWidth: isLargeScreen ? 1160 : undefined,
          width: "100%",
          alignSelf: "center",
          gap: 12,
        },

        topBar: {
          minHeight: 44,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        topRightActions: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },

        topIconPill: {
          width: 40,
          height: 40,
          borderRadius: 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
          alignItems: "center",
          justifyContent: "center",
        },

        topIconPillActive: {
          backgroundColor: Theme.colors.primary,
          borderColor: Theme.colors.primary,
        },

        topSpacer: {
          width: 40,
        },

        topCenterPill: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: 14,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
        },

        liveDot: {
          width: 7,
          height: 7,
          borderRadius: 999,
          backgroundColor: "#EF4444",
        },

        topCenterText: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 1.3,
          color: Theme.colors.text,
        },

        workspace: {
          flex: 1,
          flexDirection: isLargeScreen ? "row" : "column",
          gap: isLargeScreen ? 22 : 12,
          minHeight: 0,
        },

        playerScroll: {
          flex: isLargeScreen ? 1.05 : 1,
        },

        playerColumn: {
          flexGrow: 1,
          justifyContent: "center",
          gap: 12,
          paddingBottom: 10,
        },

        studioCard: {
          borderRadius: 28,
          padding: isLargeScreen ? 22 : 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.06),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.12),
          gap: 14,
        },

        artworkStage: {
          alignItems: "center",
          justifyContent: "center",
        },

        largeArtwork: {
          width: artworkSize,
          height: artworkSize,
          borderRadius: 20,
          backgroundColor: withOpacity(Theme.colors.text, 0.08),
        },

        artworkPlaceholder: {
          alignItems: "center",
          justifyContent: "center",
        },

        trackHeader: {
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        },

        trackInfo: {
          flex: 1,
          gap: 3,
        },

        trackTitle: {
          color: Theme.colors.text,
          fontSize: isLargeScreen ? 22 : 19,
          fontWeight: "800",
          letterSpacing: -0.4,
        },

        trackArtist: {
          color: withOpacity(Theme.colors.text, 0.7),
          fontSize: 13,
          fontWeight: "500",
        },

        liveBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: "#EF4444",
        },

        liveDotWhite: {
          width: 6,
          height: 6,
          borderRadius: 999,
          backgroundColor: "#FFFFFF",
        },

        liveBadgeText: {
          fontSize: 10,
          fontWeight: "800",
          letterSpacing: 0.8,
          color: "#FFFFFF",
        },

        liveStreamBanner: {
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 14,
          backgroundColor: withOpacity("#EF4444", 0.12),
          borderWidth: 1,
          borderColor: withOpacity("#EF4444", 0.28),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        },

        liveStreamText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        progressBlock: {
          gap: 0,
        },

        slider: {
          width: "100%",
          height: 30,
        },

        timeRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: -4,
        },

        time: {
          color: withOpacity(Theme.colors.text, 0.65),
          fontSize: 11,
          fontVariant: ["tabular-nums"],
        },

        controls: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 4,
          marginTop: 2,
        },

        controlButton: {
          width: 42,
          height: 42,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
        },

        controlDisabled: {
          opacity: 0.3,
        },

        playButton: {
          width: 58,
          height: 58,
          borderRadius: 999,
          backgroundColor: Theme.colors.primary,
          alignItems: "center",
          justifyContent: "center",
        },

        repeatWrap: {
          position: "relative",
          alignItems: "center",
          justifyContent: "center",
        },

        repeatOne: {
          position: "absolute",
          fontSize: 8,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        mobileBottomRow: {
          gap: 10,
        },

        upNextPillBtn: {
          alignSelf: "center",
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.28),
        },

        upNextPillText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.primary,
        },

        mobilePillActions: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          flexWrap: "wrap",
        },

        rightTabRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          padding: 4,
          borderRadius: 16,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
        },

        rightTabBtn: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingVertical: 8,
          borderRadius: 12,
        },

        rightTabBtnActive: {
          backgroundColor: Theme.colors.primary,
        },

        rightTabText: {
          fontSize: 12,
          fontWeight: "700",
          color: Theme.colors.text,
        },

        rightTabTextActive: {
          color: Theme.colors.background,
        },

        rightColumn: {
          flex: isLargeScreen ? 0.95 : 1,
          maxWidth: isLargeScreen ? 460 : undefined,
          gap: 12,
          minHeight: 0,
        },

        queueCard: {
          flex: 1,
          minHeight: 140,
          borderRadius: 24,
          padding: isLargeScreen ? 18 : 14,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.text, 0.1),
          gap: 10,
        },

        queueHeader: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        },

        queueTitle: {
          color: Theme.colors.text,
          fontSize: 16,
          fontWeight: "800",
        },

        queueSubtitle: {
          color: withOpacity(Theme.colors.text, 0.6),
          fontSize: 12,
          marginTop: 2,
        },

        queueCountPill: {
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.14),
        },

        queueCountText: {
          fontSize: 11,
          fontWeight: "800",
          color: Theme.colors.primary,
        },

        queueListContent: {
          paddingBottom: 8,
          gap: 6,
        },

        emptyQueue: {
          color: withOpacity(Theme.colors.text, 0.55),
          textAlign: "center",
          fontSize: 12,
          paddingVertical: 24,
        },

        songCardWrap: {
          marginBottom: 2,
        },

        pressed: {
          opacity: 0.84,
        },
      }),
    [Theme, isLargeScreen, artworkSize],
  );
};

const PlayedBy = () => {
  const lastSocketUser = useAuthStore((state) => state.lastSocketUser);
  const id: any = useAuthStore((state) => state.user?.id);
  const { data } = useGetUserByIdQuery(lastSocketUser || id);
  const { Theme } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 18,
          backgroundColor: withOpacity(Theme.colors.text, 0.05),
          borderWidth: 1,
          borderColor: withOpacity(Theme.colors.primary, 0.25),
          gap: 12,
        },
        avatar: {
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: withOpacity(Theme.colors.primary, 0.16),
          alignItems: "center",
          justifyContent: "center",
        },
        content: {
          flex: 1,
          gap: 2,
        },
        eyebrow: {
          fontSize: 9,
          fontWeight: "800",
          letterSpacing: 1,
          color: withOpacity(Theme.colors.text, 0.58),
          textTransform: "uppercase",
        },
        name: {
          fontSize: 14,
          fontWeight: "700",
          color: Theme.colors.text,
        },
        status: {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 9,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: withOpacity(Theme.colors.primary, 0.15),
        },
        statusText: {
          fontSize: 10,
          fontWeight: "700",
          color: Theme.colors.primary,
        },
      }),
    [Theme],
  );

  return (
    <View style={styles.container}>
      <View style={styles.avatar}>
        <Headphones size={18} color={Theme.colors.primary} />
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>Played by</Text>
        <Text style={styles.name} numberOfLines={1}>
          {data?.name || "Unknown User"}
        </Text>
      </View>

      <View style={styles.status}>
        <Text style={styles.statusText}>Listener</Text>
      </View>
    </View>
  );
};
