import { computeEffectiveEqualizer } from "@/components/player/audioEffects.utils";
import { withOpacity } from "@/screens/auth";
import { EqPreset, useSettingsStore } from "@/store/settings.store";
import { useTheme } from "@/themes/theme.context";
import Slider from "@react-native-community/slider";
import { Sliders, Sparkles, Waves } from "lucide-react-native";
import { memo, useEffect, useMemo } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { moderateScale } from "react-native-fluid-styles";
import { AudioEffects } from "../../../../../modules/audio-effects";

const EQ_PRESETS: { id: EqPreset; label: string }[] = [
  { id: "flat", label: "Flat" },
  { id: "bass", label: "Bass" },
  { id: "vocal", label: "Vocal" },
  { id: "pop", label: "Pop" },
  { id: "rock", label: "Rock" },
  { id: "custom", label: "Custom" },
];

const EQ_BAND_LABELS = ["60Hz", "230Hz", "910Hz", "3.6kHz", "14kHz"];

const REVERB_QUICK_STEPS = [0, 10, 20, 35, 50, 75, 100];
const SMOOTH_QUICK_STEPS = [0, 20, 40, 60, 80, 100];

const DrawerAudioEffects = () => {
  const { Theme } = useTheme();
  const colors = Theme.colors;

  const equalizerEnabled = useSettingsStore((state) => state.equalizerEnabled);
  const equalizerPreset = useSettingsStore((state) => state.equalizerPreset);
  const equalizerBands = useSettingsStore((state) => state.equalizerBands);
  const reverbPercent = useSettingsStore((state) => state.reverbPercent);
  const smoothPercent = useSettingsStore((state) => state.smoothPercent);

  const setEqualizerEnabled = useSettingsStore(
    (state) => state.setEqualizerEnabled,
  );
  const setEqualizerPreset = useSettingsStore(
    (state) => state.setEqualizerPreset,
  );
  const setEqualizerBand = useSettingsStore((state) => state.setEqualizerBand);
  const setReverbPercent = useSettingsStore((state) => state.setReverbPercent);
  const setSmoothPercent = useSettingsStore((state) => state.setSmoothPercent);

  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    const effectiveEq = computeEffectiveEqualizer(
      equalizerEnabled,
      equalizerBands,
      smoothPercent,
    );
    void AudioEffects.setEqualizer(effectiveEq.enabled, effectiveEq.bands);
  }, [equalizerEnabled, equalizerBands, smoothPercent]);

  useEffect(() => {
    void AudioEffects.setReverb(reverbPercent);
  }, [reverbPercent]);

  return (
    <View style={styles.root}>
      {/* Equalizer Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <Sliders size={moderateScale(14)} color={colors.primary} />
            <Text style={styles.cardTitle}>Equalizer</Text>
          </View>

          <View style={styles.switchWrap}>
            <Text style={styles.statusLabel}>
              {equalizerEnabled ? "ON" : "OFF"}
            </Text>
            <Switch
              value={equalizerEnabled}
              onValueChange={setEqualizerEnabled}
              trackColor={{
                false: withOpacity(colors.text, 0.18),
                true: withOpacity(colors.primary, 0.5),
              }}
              thumbColor={equalizerEnabled ? colors.primary : colors.text}
            />
          </View>
        </View>

        <View
          style={[
            styles.eqBody,
            !equalizerEnabled && styles.eqDisabled,
          ]}
          pointerEvents={equalizerEnabled ? "auto" : "none"}
        >
          {/* Presets */}
          <View style={styles.presetRow}>
            {EQ_PRESETS.map((preset) => {
              const selected =
                equalizerEnabled && equalizerPreset === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => setEqualizerPreset(preset.id)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    selected && styles.presetChipActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      selected && styles.presetTextActive,
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* 5-Band EQ Sliders */}
          <View style={styles.bandsList}>
            {EQ_BAND_LABELS.map((freq, index) => {
              const db = equalizerBands[index] ?? 0;
              return (
                <View key={freq} style={styles.bandRow}>
                  <Text style={styles.bandFreq}>{freq}</Text>
                  <Slider
                    style={styles.bandSlider}
                    minimumValue={-12}
                    maximumValue={12}
                    step={1}
                    value={db}
                    onValueChange={(val) => setEqualizerBand(index, val)}
                    minimumTrackTintColor={colors.primary}
                    maximumTrackTintColor={withOpacity(colors.text, 0.18)}
                    thumbTintColor={colors.primary}
                  />
                  <Text style={styles.bandDb}>
                    {db > 0 ? `+${db}` : db}dB
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* Reverb Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <Waves size={moderateScale(14)} color={colors.primary} />
            <Text style={styles.cardTitle}>Reverb</Text>
          </View>

          <View style={styles.percentBadge}>
            <Text style={styles.percentBadgeText}>
              {reverbPercent === 0 ? "OFF" : `${reverbPercent}%`}
            </Text>
          </View>
        </View>

        <Slider
          style={styles.reverbSlider}
          minimumValue={0}
          maximumValue={100}
          step={5}
          value={reverbPercent}
          onValueChange={setReverbPercent}
          minimumTrackTintColor={colors.primary}
          maximumTrackTintColor={withOpacity(colors.text, 0.18)}
          thumbTintColor={colors.primary}
        />

        <View style={styles.reverbChips}>
          {REVERB_QUICK_STEPS.map((pct) => {
            const active = reverbPercent === pct;
            return (
              <Pressable
                key={pct}
                onPress={() => setReverbPercent(pct)}
                style={({ pressed }) => [
                  styles.reverbChip,
                  active && styles.reverbChipActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.reverbChipText,
                    active && styles.reverbChipTextActive,
                  ]}
                >
                  {pct === 0 ? "Off" : `${pct}%`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Smooth (De-Harsh) Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.titleRow}>
            <Sparkles size={moderateScale(14)} color={colors.primary} />
            <Text style={styles.cardTitle}>Smooth</Text>
          </View>

          <View style={styles.percentBadge}>
            <Text style={styles.percentBadgeText}>
              {smoothPercent === 0 ? "OFF" : `${smoothPercent}%`}
            </Text>
          </View>
        </View>

        <Text style={styles.smoothSubtitle}>
          Softens harsh highs &amp; vocal sibilance
        </Text>

        <Slider
          style={styles.reverbSlider}
          minimumValue={0}
          maximumValue={100}
          step={5}
          value={smoothPercent}
          onValueChange={setSmoothPercent}
          minimumTrackTintColor={colors.primary}
          maximumTrackTintColor={withOpacity(colors.text, 0.18)}
          thumbTintColor={colors.primary}
        />

        <View style={styles.reverbChips}>
          {SMOOTH_QUICK_STEPS.map((pct) => {
            const active = smoothPercent === pct;
            return (
              <Pressable
                key={pct}
                onPress={() => setSmoothPercent(pct)}
                style={({ pressed }) => [
                  styles.reverbChip,
                  active && styles.reverbChipActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.reverbChipText,
                    active && styles.reverbChipTextActive,
                  ]}
                >
                  {pct === 0 ? "Off" : `${pct}%`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {!AudioEffects.isAvailable ? (
        <Text style={styles.nativeHint}>
          Rebuild the Android dev client (npx expo run:android) to activate
          native audio effects.
        </Text>
      ) : null}
    </View>
  );
};

export const MemoizedDrawerAudioEffects = memo(DrawerAudioEffects);

const createStyles = (colors: any) =>
  StyleSheet.create({
    root: {
      gap: moderateScale(10),
    },

    card: {
      borderRadius: moderateScale(12),
      padding: moderateScale(12),
      backgroundColor: withOpacity(colors.text, 0.04),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withOpacity(colors.text, 0.12),
      gap: moderateScale(10),
    },

    cardHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateScale(7),
    },

    cardTitle: {
      fontSize: moderateScale(13),
      fontWeight: "700",
      color: colors.text,
    },

    switchWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateScale(6),
    },

    statusLabel: {
      fontSize: moderateScale(10),
      fontWeight: "800",
      letterSpacing: 0.8,
      color: withOpacity(colors.text, 0.65),
    },

    eqBody: {
      gap: moderateScale(10),
    },

    eqDisabled: {
      opacity: 0.42,
    },

    presetRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: moderateScale(6),
    },

    presetChip: {
      paddingHorizontal: moderateScale(10),
      paddingVertical: moderateScale(5),
      borderRadius: 999,
      backgroundColor: withOpacity(colors.text, 0.05),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withOpacity(colors.text, 0.12),
    },

    presetChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    presetText: {
      fontSize: moderateScale(11),
      fontWeight: "600",
      color: withOpacity(colors.text, 0.8),
    },

    presetTextActive: {
      color: colors.background,
      fontWeight: "700",
    },

    bandsList: {
      gap: moderateScale(4),
    },

    bandRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: moderateScale(6),
    },

    bandFreq: {
      width: moderateScale(42),
      fontSize: moderateScale(10),
      fontWeight: "600",
      color: withOpacity(colors.text, 0.7),
    },

    bandSlider: {
      flex: 1,
      height: moderateScale(28),
    },

    bandDb: {
      width: moderateScale(36),
      fontSize: moderateScale(10),
      fontWeight: "700",
      textAlign: "right",
      color: colors.primary,
    },

    percentBadge: {
      paddingHorizontal: moderateScale(9),
      paddingVertical: moderateScale(3),
      borderRadius: 999,
      backgroundColor: withOpacity(colors.primary, 0.14),
    },

    percentBadgeText: {
      fontSize: moderateScale(11),
      fontWeight: "800",
      color: colors.primary,
    },

    reverbSlider: {
      width: "100%",
      height: moderateScale(30),
    },

    reverbChips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: moderateScale(6),
    },

    reverbChip: {
      paddingHorizontal: moderateScale(9),
      paddingVertical: moderateScale(5),
      borderRadius: 999,
      backgroundColor: withOpacity(colors.text, 0.05),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withOpacity(colors.text, 0.12),
    },

    reverbChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    reverbChipText: {
      fontSize: moderateScale(11),
      fontWeight: "600",
      color: withOpacity(colors.text, 0.8),
    },

    reverbChipTextActive: {
      color: colors.background,
      fontWeight: "700",
    },

    smoothSubtitle: {
      fontSize: moderateScale(10),
      color: withOpacity(colors.text, 0.58),
      marginTop: moderateScale(4),
    },

    pressed: {
      opacity: 0.84,
    },

    nativeHint: {
      fontSize: moderateScale(10),
      lineHeight: moderateScale(14),
      color: withOpacity(colors.text, 0.55),
      paddingHorizontal: moderateScale(4),
    },
  });
